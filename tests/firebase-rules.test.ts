import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";

const EMU = process.env.FIRESTORE_EMULATOR_HOST;

describe.skipIf(!EMU)("regras do Firestore", () => {
  let env: RulesTestEnvironment;
  beforeAll(async () => {
    const [host, port] = EMU!.split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-flipos-rules",
      firestore: {
        rules: readFileSync("firestore.rules", "utf8"),
        host,
        port: Number(port),
      },
    });
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore();
      await setDoc(doc(db, "orgs/A"), {
        name: "A",
        plan: "free",
        memberIds: ["ana"],
        members: { ana: "dono" },
      });
      await setDoc(doc(db, "orgs/B"), {
        name: "B",
        plan: "free",
        memberIds: ["beto"],
        members: { beto: "dono" },
      });
      await setDoc(doc(db, "properties/p1"), {
        orgId: "A",
        name: "Apto",
        guestIds: ["cli"],
        guests: { cli: "convidado_leitura" },
      });
      await setDoc(doc(db, "properties/p1/scenarios/s1"), { name: "Base" });
      await setDoc(doc(db, "properties/p2"), {
        orgId: "A",
        name: "Casa",
        guestIds: [],
        guests: {},
      });
    });
  });
  afterAll(async () => env?.cleanup());

  it("membro lê a conta e os imóveis dela", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertSucceeds(getDoc(doc(db, "orgs/A")));
    await assertSucceeds(
      getDocs(query(collection(db, "properties"), where("orgId", "==", "A"))),
    );
  });

  it("outra conta não lê nada", async () => {
    const db = env.authenticatedContext("beto").firestore();
    await assertFails(getDoc(doc(db, "orgs/A")));
    await assertFails(getDoc(doc(db, "properties/p1")));
  });

  it("convidado lê só o imóvel dele", async () => {
    const db = env.authenticatedContext("cli").firestore();
    await assertSucceeds(getDoc(doc(db, "properties/p1")));
    await assertFails(getDoc(doc(db, "properties/p2")));
    await assertFails(getDoc(doc(db, "orgs/A")));
  });

  it("ninguém escreve pelo navegador, nem o dono", async () => {
    const db = env.authenticatedContext("ana").firestore();
    await assertFails(
      setDoc(doc(db, "orgs/A"), { plan: "pro" }, { merge: true }),
    );
    await assertFails(
      setDoc(doc(db, "properties/p3"), { orgId: "A", name: "X" }),
    );
  });

  it("cenários seguem o imóvel", async () => {
    const ana = env.authenticatedContext("ana").firestore();
    await assertSucceeds(getDoc(doc(ana, "properties/p1/scenarios/s1")));
    await assertSucceeds(getDocs(collection(ana, "properties/p1/scenarios")));
    await assertFails(
      setDoc(doc(ana, "properties/p1/scenarios/s2"), { name: "X" }),
    );
    const cli = env.authenticatedContext("cli").firestore();
    await assertSucceeds(getDoc(doc(cli, "properties/p1/scenarios/s1")));
    const beto = env.authenticatedContext("beto").firestore();
    await assertFails(getDoc(doc(beto, "properties/p1/scenarios/s1")));
  });

  it("anônimo não lê", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, "properties/p1")));
    expect(true).toBe(true);
  });
});
