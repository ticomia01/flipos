import { beforeEach, describe, expect, it } from "vitest";
import { memoryBackend, resetMemStore } from "@/lib/backend/memory";
import type { NewProperty } from "@/lib/backend/types";

const np = (name: string): NewProperty => ({ name, kind: "apartamento", objective: "flip", modality: "mercado" });

beforeEach(() => resetMemStore());

describe("backend em memória espelha as regras do banco", () => {
  it("isola contas por usuário", async () => {
    const ana = memoryBackend("ana@x.com");
    const beto = memoryBackend("beto@x.com");
    const org = await ana.createOrg("Conta Ana");
    await ana.createProperty(org, np("Apto 402"));
    expect(await beto.myOrgs()).toEqual([]);
    expect(await beto.listProperties(org)).toEqual([]);
    await expect(beto.createProperty(org, np("X"))).rejects.toThrow(/permissão/);
  });

  it("grátis: 1 ativo, arquivar libera, reativar é barrado", async () => {
    const b = memoryBackend("ana@x.com");
    const org = await b.createOrg("C");
    const a = await b.createProperty(org, np("A"));
    await expect(b.createProperty(org, np("B"))).rejects.toThrow(/1 imóvel ativo/);
    await b.setPhase(a.id, "vendido");
    await b.createProperty(org, np("B"));
    await expect(b.setPhase(a.id, "obra")).rejects.toThrow(/1 imóvel ativo/);
  });

  it("sem login não faz nada", async () => {
    const b = memoryBackend(null);
    expect(await b.getUser()).toBeNull();
    await expect(b.createOrg("C")).rejects.toThrow(/Entre/);
  });
});
