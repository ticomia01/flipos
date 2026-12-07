import { beforeAll, describe, expect, it } from "vitest";
import { makeDb, type TestDb } from "./pglite";

let t: TestDb;
let ana: string, beto: string, cliente: string;
let orgA: string, orgB: string, propA: string, propA2: string;

const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await t.db.query<T>(sql, params)).rows;

beforeAll(async () => {
  t = await makeDb();
  ana = await t.seedUser("ana@exemplo.com");
  beto = await t.seedUser("beto@exemplo.com");
  cliente = await t.seedUser("cliente@exemplo.com");
  await t.as(ana);
  orgA = (await q<{ id: string }>(`select public.create_org('Conta Ana') as id`))[0].id;
  await t.as(beto);
  orgB = (await q<{ id: string }>(`select public.create_org('Conta Beto') as id`))[0].id;
  // Conta da Ana vira Pro para ter dois imóveis e um convidado
  await t.admin();
  await q(`update orgs set plan = 'pro' where id = $1`, [orgA]);
  await t.as(ana);
  propA = (await q<{ id: string }>(`insert into properties (org_id, name) values ($1, 'Apto 402') returning id`, [orgA]))[0].id;
  propA2 = (await q<{ id: string }>(`insert into properties (org_id, name) values ($1, 'Casa Lago') returning id`, [orgA]))[0].id;
  await q(`insert into property_members (property_id, user_id, role) values ($1, $2, 'convidado_leitura')`, [propA, cliente]);
});

describe("isolamento entre contas (RLS)", () => {
  it("cria o perfil junto com o usuário", async () => {
    await t.as(ana);
    expect((await q(`select name from profiles where id = $1`, [ana]))[0]).toEqual({ name: "ana" });
  });

  it("cada um só vê a própria conta e os próprios imóveis", async () => {
    await t.as(ana);
    expect((await q<{ name: string }>(`select name from orgs`)).map((r) => r.name)).toEqual(["Conta Ana"]);
    expect(await q(`select name from properties order by name`)).toEqual([{ name: "Apto 402" }, { name: "Casa Lago" }]);
    await t.as(beto);
    expect(await q(`select name from properties`)).toEqual([]);
    expect(await q(`select * from org_members where org_id = $1`, [orgA])).toEqual([]);
  });

  it("não insere imóvel em conta alheia", async () => {
    await t.as(beto);
    await expect(q(`insert into properties (org_id, name) values ($1, 'Invasão')`, [orgA])).rejects.toThrow(/row-level security/);
  });

  it("anônimo não vê nada", async () => {
    await t.as(null);
    await expect(q(`select * from properties`)).rejects.toThrow(/permission denied/);
  });

  it("convidado de leitura vê só o imóvel dele e não edita", async () => {
    await t.as(cliente);
    expect(await q(`select name from properties`)).toEqual([{ name: "Apto 402" }]);
    expect(await q(`select name from orgs`)).toEqual([]);
    const upd = await t.db.query(`update properties set name = 'X' where id = $1`, [propA]);
    expect(upd.affectedRows).toBe(0);
    expect(await q(`select id from properties where id = $1`, [propA2])).toEqual([]);
  });

  it("ninguém muda o próprio plano nem move imóvel de conta pelo navegador", async () => {
    await t.as(beto);
    await expect(q(`update orgs set plan = 'pro' where id = $1`, [orgB])).rejects.toThrow(/permission denied/);
    await t.as(ana);
    await expect(q(`update properties set org_id = $1 where id = $2`, [orgB, propA])).rejects.toThrow(/permission denied/);
  });

  it("create_org exige login", async () => {
    await t.as(null);
    await expect(q(`select public.create_org('X')`)).rejects.toThrow();
  });
});
