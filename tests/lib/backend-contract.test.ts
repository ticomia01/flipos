import { beforeEach, describe, expect, it } from "vitest";
import { initializeApp, getApps } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { firestoreBackend } from "@/lib/backend/firestore";
import {
  memAddMember,
  memoryBackend,
  memSetPlan,
  resetMemStore,
} from "@/lib/backend/memory";
import { QUICK_DEFAULTS } from "@/engine/quick";
import type { Backend, NewProperty } from "@/lib/backend/types";

/** As mesmas regras valem para o backend em memória (demo) e para o Firestore (produção). */

const np = (name: string): NewProperty => ({
  name,
  kind: "apartamento",
  objective: "flip",
  modality: "mercado",
});
const EMU = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = "demo-flipos";

type Kit = {
  as(email: string | null): Backend;
  reset(): Promise<void>;
  setPlan(orgId: string, plan: "pro"): Promise<void>;
  addGuest?(propId: string, email: string, role: string): Promise<void>;
  addMember(orgId: string, email: string, role: string): Promise<void>;
};

const memoryKit: Kit = {
  as: (email) => memoryBackend(email),
  reset: async () => resetMemStore(),
  setPlan: async (orgId, plan) => memSetPlan(orgId, plan),
  addMember: async (o, e, r) => memAddMember(o, e, r),
};

function firestoreKit(): Kit {
  const app = getApps()[0] ?? initializeApp({ projectId: PROJECT });
  const db = getFirestore(app);
  const uid = (e: string) => "u_" + e.replace(/\W/g, "_");
  return {
    as: (email) =>
      firestoreBackend(
        db,
        email ? { id: uid(email), email, name: email.split("@")[0] } : null,
      ),
    reset: async () => {
      await fetch(
        `http://${EMU}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
        { method: "DELETE" },
      );
    },
    setPlan: async (orgId, plan) => {
      await db.collection("orgs").doc(orgId).update({ plan });
    },
    addMember: async (orgId, email, role) => {
      await db
        .collection("orgs")
        .doc(orgId)
        .update({
          [`members.${uid(email)}`]: role,
          memberIds: FieldValue.arrayUnion(uid(email)),
        });
    },
    addGuest: async (propId, email, role) => {
      await db
        .collection("properties")
        .doc(propId)
        .update({ [`guests.${uid(email)}`]: role, guestIds: [uid(email)] });
    },
  };
}

function contract(name: string, kit: () => Kit, opts: { pro: boolean }) {
  describe(name, () => {
    let k: Kit;
    beforeEach(async () => {
      k = kit();
      await k.reset();
    });

    it("isola contas por usuário", async () => {
      const ana = k.as("ana@x.com");
      const beto = k.as("beto@x.com");
      const org = await ana.createOrg("Conta Ana");
      await ana.createProperty(org, np("Apto 402"));
      expect((await ana.myOrgs()).map((o) => [o.name, o.role, o.plan])).toEqual(
        [["Conta Ana", "dono", "free"]],
      );
      expect(await beto.myOrgs()).toEqual([]);
      expect(await beto.listProperties(org)).toEqual([]);
      await expect(beto.createProperty(org, np("X"))).rejects.toThrow(
        /permissão/,
      );
    });

    it("grátis: 1 ativo, arquivar libera, reativar é barrado", async () => {
      const b = k.as("ana@x.com");
      const org = await b.createOrg("C");
      const a = await b.createProperty(org, np("A"));
      expect(a.phase).toBe("oportunidade");
      await expect(b.createProperty(org, np("B"))).rejects.toThrow(
        /1 imóvel ativo/,
      );
      await b.setPhase(a.id, "vendido");
      await b.createProperty(org, np("B"));
      await expect(b.setPhase(a.id, "obra")).rejects.toThrow(/1 imóvel ativo/);
      expect((await b.listProperties(org)).map((p) => p.phase).sort()).toEqual([
        "oportunidade",
        "vendido",
      ]);
    });

    it("mudar a fase de um imóvel ativo é livre", async () => {
      const b = k.as("ana@x.com");
      const org = await b.createOrg("C");
      const a = await b.createProperty(org, np("A"));
      await b.setPhase(a.id, "obra");
      expect((await b.listProperties(org))[0].phase).toBe("obra");
    });

    it("sem login não faz nada", async () => {
      const b = k.as(null);
      expect(await b.getUser()).toBeNull();
      await expect(b.createOrg("C")).rejects.toThrow(/Entre/);
    });

    it("nome vazio é recusado", async () => {
      const b = k.as("ana@x.com");
      await expect(b.createOrg("  ")).rejects.toThrow(/nome/);
      const org = await b.createOrg("C");
      await expect(b.createProperty(org, np(" "))).rejects.toThrow(/nome/);
    });

    it("parâmetros e metas da conta: só dono/admin, chaves conhecidas, null volta ao padrão", async () => {
      const ana = k.as("ana@x.com");
      const org = await ana.createOrg("C");
      await ana.updateOrgParams(org, { meta: 25, goal_prazoMax: 12, xyz: 1 });
      expect((await ana.myOrgs())[0].params).toEqual({
        meta: 25,
        goal_prazoMax: 12,
      });
      await ana.updateOrgParams(org, { meta: null });
      expect((await ana.myOrgs())[0].params).toEqual({ goal_prazoMax: 12 });
      await expect(ana.updateOrgParams(org, { meta: "abc" })).rejects.toThrow(
        /inválido/,
      );
      await k.addMember(org, "ger@x.com", "gestor");
      await expect(
        k.as("ger@x.com").updateOrgParams(org, { meta: 1 }),
      ).rejects.toThrow(/permissão/);
    });

    it("ficha do imóvel: lê, edita e esconde de outra conta", async () => {
      const ana = k.as("ana@x.com");
      const org = await ana.createOrg("C");
      const p = await ana.createProperty(org, np("Apto"));
      await ana.updateProperty(p.id, {
        area: 82.5,
        city: " Brasília ",
        address: "SQS 308",
        notes: "vista livre",
      });
      expect(await ana.getProperty(p.id)).toMatchObject({
        area: 82.5,
        city: "Brasília",
        address: "SQS 308",
        notes: "vista livre",
        name: "Apto",
      });
      await expect(ana.updateProperty(p.id, { name: " " })).rejects.toThrow(
        /nome/,
      );
      await expect(ana.updateProperty(p.id, { area: -1 })).rejects.toThrow(
        /Área/,
      );
      const beto = k.as("beto@x.com");
      expect(await beto.getProperty(p.id)).toBeNull();
      await expect(beto.updateProperty(p.id, { name: "X" })).rejects.toThrow(
        /não encontrado/,
      );
      await expect(beto.listScenarios(p.id)).rejects.toThrow(/não encontrado/);
      expect(await ana.getProperty("nao-existe")).toBeNull();
    });

    it("cenários: Base automático, salvar, limite de 8, nunca zero, leitura não edita", async () => {
      const ana = k.as("ana@x.com");
      const org = await ana.createOrg("C");
      const p = await ana.createProperty(org, {
        ...np("Apto"),
        objective: "comprar_morar",
        modality: "leilao_extra",
      });
      await ana.updateProperty(p.id, { area: 70 });
      const [base] = await ana.listScenarios(p.id);
      expect(base.name).toBe("Base");
      expect(base.input).toMatchObject({
        obj: "comprar_morar",
        mod: "leilao_extra",
        area: 70,
      });
      const upd = await ana.saveScenario(p.id, {
        id: base.id,
        name: "Base",
        input: { ...base.input, preco: 410000 },
      });
      expect(upd.id).toBe(base.id);
      const s2 = await ana.saveScenario(p.id, {
        name: "Lance agressivo",
        input: { ...QUICK_DEFAULTS, preco: 380000, lixo: 1 } as never,
      });
      expect(s2.input).not.toHaveProperty("lixo");
      let list = await ana.listScenarios(p.id);
      expect(list.map((x) => [x.name, x.input.preco])).toEqual([
        ["Base", 410000],
        ["Lance agressivo", 380000],
      ]);
      for (let i = 3; i <= 8; i++)
        await ana.saveScenario(p.id, { name: "S" + i, input: QUICK_DEFAULTS });
      await expect(
        ana.saveScenario(p.id, { name: "S9", input: QUICK_DEFAULTS }),
      ).rejects.toThrow(/8 cenários/);
      list = await ana.listScenarios(p.id);
      for (const x of list.slice(1)) await ana.deleteScenario(p.id, x.id);
      await expect(ana.deleteScenario(p.id, list[0].id)).rejects.toThrow(
        /pelo menos um/,
      );
      await expect(
        ana.saveScenario(p.id, { name: " ", input: QUICK_DEFAULTS }),
      ).rejects.toThrow(/nome/);
      await k.addMember(org, "socio@x.com", "socio");
      const socio = k.as("socio@x.com");
      expect((await socio.listScenarios(p.id)).length).toBe(1);
      await expect(
        socio.saveScenario(p.id, { name: "X", input: QUICK_DEFAULTS }),
      ).rejects.toThrow(/permissão/);
      await expect(socio.updateProperty(p.id, { notes: "x" })).rejects.toThrow(
        /permissão/,
      );
    });

    if (opts.pro)
      it("Pro aceita vários ativos; convidado vê só o imóvel dele e não edita", async () => {
        const ana = k.as("ana@x.com");
        const org = await ana.createOrg("C");
        await k.setPlan(org, "pro");
        const a = await ana.createProperty(org, np("A"));
        await ana.createProperty(org, np("B"));
        await ana.createProperty(org, np("C"));
        await k.addGuest!(a.id, "cli@x.com", "convidado_leitura");
        const cli = k.as("cli@x.com");
        expect((await cli.listProperties(org)).map((p) => p.name)).toEqual([
          "A",
        ]);
        await expect(cli.setPhase(a.id, "obra")).rejects.toThrow(/permissão/);
      });
  });
}

contract("backend em memória", () => memoryKit, { pro: false });
describe.skipIf(!EMU)("Firestore (emulador)", () =>
  contract("backend Firestore", firestoreKit, { pro: true }),
);
