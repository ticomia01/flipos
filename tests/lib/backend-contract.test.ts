import { beforeEach, describe, expect, it } from "vitest";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { firestoreBackend } from "@/lib/backend/firestore";
import { memoryBackend, resetMemStore } from "@/lib/backend/memory";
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
};

const memoryKit: Kit = {
  as: (email) => memoryBackend(email),
  reset: async () => resetMemStore(),
  setPlan: async () => {
    throw new Error("n/a");
  },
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
