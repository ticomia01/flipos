import { beforeEach, describe, expect, it } from "vitest";
import { makeDb, type TestDb } from "./pglite";

let t: TestDb;
let dono: string, outro: string, org: string;
const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await t.db.query<T>(sql, params)).rows;
const addProp = (name: string, phase = "oportunidade") =>
  q<{ id: string }>(`insert into properties (org_id, name, phase) values ($1, $2, $3) returning id`, [org, name, phase]);

beforeEach(async () => {
  t = await makeDb();
  dono = await t.seedUser("dono@exemplo.com");
  outro = await t.seedUser("outro@exemplo.com");
  await t.as(dono);
  org = (await q<{ id: string }>(`select public.create_org('Grátis') as id`))[0].id;
});

describe("plano grátis", () => {
  it("1 imóvel ativo; o 2º é recusado", async () => {
    await addProp("Primeiro");
    await expect(addProp("Segundo")).rejects.toThrow(/LIMITE_PLANO/);
  });

  it("arquivados não contam e liberam a vaga", async () => {
    const [{ id }] = await addProp("Primeiro");
    await addProp("Antigo vendido", "vendido");
    await addProp("Descartado", "descartado");
    await q(`update properties set phase = 'vendido' where id = $1`, [id]);
    await addProp("Novo");
    expect((await q(`select count(*)::int as n from properties`))[0]).toEqual({ n: 4 });
  });

  it("não deixa reativar um arquivado quando já há um ativo", async () => {
    const [{ id }] = await addProp("Vendido", "vendido");
    await addProp("Ativo");
    await expect(q(`update properties set phase = 'obra' where id = $1`, [id])).rejects.toThrow(/LIMITE_PLANO/);
  });

  it("mudar a fase de um imóvel já ativo continua permitido", async () => {
    const [{ id }] = await addProp("Ativo");
    await q(`update properties set phase = 'obra' where id = $1`, [id]);
    expect((await q(`select phase from properties`))[0]).toEqual({ phase: "obra" });
  });

  it("só 1 usuário", async () => {
    await expect(q(`insert into org_members (org_id, user_id, role) values ($1, $2, 'gestor')`, [org, outro])).rejects.toThrow(/LIMITE_PLANO/);
  });

  it("entitlements mostra os limites", async () => {
    expect(await q(`select plan, max_users, max_active_properties from entitlements`)).toEqual([
      { plan: "free", max_users: 1, max_active_properties: 1 },
    ]);
  });
});

describe("plano Pro", () => {
  it("vários imóveis ativos e vários membros", async () => {
    await t.admin();
    await q(`update orgs set plan = 'pro'`);
    await t.as(dono);
    for (const n of ["A", "B", "C"]) await addProp(n);
    await q(`insert into org_members (org_id, user_id, role) values ($1, $2, 'gestor')`, [org, outro]);
    expect((await q(`select count(*)::int as n from org_members`))[0]).toEqual({ n: 2 });
    expect((await q(`select max_active_properties from entitlements`))[0]).toEqual({ max_active_properties: null });
  });
});
