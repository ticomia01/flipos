import { FieldValue, type Firestore } from "firebase-admin/firestore";
import {
  isActivePhase,
  PHASES,
  UserError,
  type Backend,
  type NewProperty,
  type Org,
  type Phase,
  type Property,
  type ModuleData,
  type Scenario,
  type Supplier,
  type User,
} from "./types";
import {
  ADMIN_ROLES,
  baseScenarioInput,
  cleanParams,
  cleanPropertyPatch,
  cleanQuickInput,
  cleanModule,
  cleanScenarioName,
  cleanSupplierInput,
  EDIT_ROLES,
  MODULE_EMPTY,
  MAX_SCENARIOS,
  MSG,
} from "./validate";

/**
 * Backend no Firestore. Todas as escritas passam por aqui (Admin SDK, no servidor), em transações
 * que conferem o papel do usuário e o limite do plano. As regras do Firestore só liberam leitura a membros.
 *
 * orgs/{orgId}: name, plan, params, modules, createdBy, createdAt, members {uid: papel}, memberIds [uid]
 * properties/{id}: orgId, name, kind, city, uf, address, area, notes, objective, modality, phase, data, createdBy, createdAt, updatedAt, guests {uid: papel}, guestIds [uid]
 * properties/{id}/scenarios/{sid}: name, input (QuickInput), order, updatedAt
 * properties/{id}/modules/{avaliar|obra}: data (ModuleData[chave]), updatedAt, updatedBy
 * orgs/{orgId}/suppliers/{sid}: name, cat, doc, phone, email, notes, updatedAt
 */

export { EDIT_ROLES };
const ACTIVE = (Object.keys(PHASES) as Phase[]).filter(isActivePhase);
const FREE_LIMIT = MSG.freeLimit;
const NO_PERM = MSG.noPerm;

type OrgDoc = {
  name: string;
  plan: "free" | "pro";
  params?: Record<string, number | string>;
  members: Record<string, string>;
  memberIds: string[];
};
const iso = (v: unknown) =>
  (v as { toDate?: () => Date })?.toDate?.().toISOString?.() ?? String(v ?? "");

const toProperty = (
  id: string,
  d: FirebaseFirestore.DocumentData,
): Property => ({
  id,
  org_id: d.orgId,
  name: d.name,
  kind: d.kind,
  city: d.city ?? null,
  uf: d.uf ?? null,
  objective: d.objective,
  modality: d.modality,
  phase: d.phase,
  area: d.area ?? null,
  address: d.address ?? null,
  notes: d.notes ?? "",
  created_at: iso(d.createdAt),
});

export function firestoreBackend(db: Firestore, user: User | null): Backend {
  const need = () => {
    if (!user) throw new UserError("Entre para continuar.");
    return user;
  };
  const orgs = db.collection("orgs");
  const props = db.collection("properties");

  /** Confere o limite de imóveis ativos dentro da transação. */
  async function checkLimit(
    tx: FirebaseFirestore.Transaction,
    orgId: string,
    org: OrgDoc,
    ignoreId?: string,
  ) {
    if (org.plan !== "free") return;
    const snap = await tx.get(
      props.where("orgId", "==", orgId).where("phase", "in", ACTIVE),
    );
    const n = snap.docs.filter((d) => d.id !== ignoreId).length;
    if (n >= 1) throw new UserError(FREE_LIMIT);
  }

  /** Lê imóvel e conta e diz o que o usuário pode fazer. */
  async function access(id: string, tx?: FirebaseFirestore.Transaction) {
    const u = need();
    const ref = props.doc(id);
    const ps = tx ? await tx.get(ref) : await ref.get();
    const p = ps.data();
    if (!p) return null;
    const os = tx
      ? await tx.get(orgs.doc(p.orgId))
      : await orgs.doc(p.orgId).get();
    const org = os.data() as OrgDoc | undefined;
    if (!org) return null;
    const role = org.members[u.id];
    const guest = p.guests?.[u.id];
    if (!role && !guest) return null;
    return {
      ref,
      p,
      org,
      canEdit: EDIT_ROLES.includes(role) || guest === "convidado_edicao",
    };
  }
  async function editable(id: string, tx?: FirebaseFirestore.Transaction) {
    const a = await access(id, tx);
    if (!a) throw new UserError(MSG.notFound);
    if (!a.canEdit) throw new UserError(NO_PERM);
    return a;
  }
  const toScenario = (
    d: FirebaseFirestore.QueryDocumentSnapshot,
  ): Scenario => ({
    id: d.id,
    name: d.data().name,
    input: cleanQuickInput(d.data().input),
    updated_at: iso(d.data().updatedAt),
  });

  return {
    mode: "firestore",
    async getUser() {
      return user;
    },
    async myOrgs() {
      const u = need();
      const snap = await orgs.where("memberIds", "array-contains", u.id).get();
      return snap.docs
        .map((d): Org => {
          const o = d.data() as OrgDoc;
          return {
            id: d.id,
            name: o.name,
            plan: o.plan,
            role: o.members[u.id],
            params: o.params ?? {},
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    },
    async createOrg(name) {
      const u = need();
      const n = name.trim().slice(0, 120);
      if (!n) throw new UserError("Dê um nome para a conta.");
      const ref = orgs.doc();
      await ref.set({
        name: n,
        plan: "free",
        params: {},
        modules: { calculadora: true },
        createdBy: u.id,
        createdAt: FieldValue.serverTimestamp(),
        members: { [u.id]: "dono" },
        memberIds: [u.id],
      });
      await db
        .collection("users")
        .doc(u.id)
        .set({ name: u.name, email: u.email }, { merge: true });
      return ref.id;
    },
    async listProperties(orgId) {
      const u = need();
      const org = await orgs.doc(orgId).get();
      if (org.exists && (org.data() as OrgDoc).memberIds.includes(u.id)) {
        const snap = await props.where("orgId", "==", orgId).get();
        return snap.docs
          .map((d) => toProperty(d.id, d.data()))
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
      }
      // convidado: só os imóveis em que foi incluído
      const snap = await props.where("guestIds", "array-contains", u.id).get();
      return snap.docs
        .filter((d) => d.data().orgId === orgId)
        .map((d) => toProperty(d.id, d.data()));
    },
    async createProperty(orgId, input: NewProperty) {
      const u = need();
      const name = input.name.trim().slice(0, 160);
      if (!name) throw new UserError("Dê um nome para o imóvel.");
      const ref = props.doc();
      await db.runTransaction(async (tx) => {
        const os = await tx.get(orgs.doc(orgId));
        const org = os.data() as OrgDoc | undefined;
        if (!org || !EDIT_ROLES.includes(org.members[u.id]))
          throw new UserError(NO_PERM);
        await checkLimit(tx, orgId, org);
        tx.set(ref, {
          orgId,
          name,
          kind: input.kind,
          city: input.city ?? null,
          uf: input.uf ?? null,
          objective: input.objective,
          modality: input.modality,
          phase: "oportunidade",
          area: null,
          address: null,
          notes: "",
          data: {},
          createdBy: u.id,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          guests: {},
          guestIds: [],
        });
      });
      return toProperty(ref.id, (await ref.get()).data()!);
    },
    async setPhase(id, phase: Phase) {
      const u = need();
      await db.runTransaction(async (tx) => {
        const ps = await tx.get(props.doc(id));
        const p = ps.data();
        if (!p) throw new UserError("Imóvel não encontrado.");
        const os = await tx.get(orgs.doc(p.orgId));
        const org = os.data() as OrgDoc;
        const canEdit =
          EDIT_ROLES.includes(org.members[u.id]) ||
          p.guests?.[u.id] === "convidado_edicao";
        if (!canEdit) throw new UserError(NO_PERM);
        if (isActivePhase(phase) && !isActivePhase(p.phase))
          await checkLimit(tx, p.orgId, org, id);
        tx.update(ps.ref, { phase, updatedAt: FieldValue.serverTimestamp() });
      });
    },
    async updateOrgParams(orgId, patch) {
      const u = need();
      const clean = cleanParams(patch);
      await db.runTransaction(async (tx) => {
        const os = await tx.get(orgs.doc(orgId));
        const org = os.data() as OrgDoc | undefined;
        if (!org || !ADMIN_ROLES.includes(org.members[u.id]))
          throw new UserError(NO_PERM);
        const upd: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(clean))
          upd[`params.${k}`] = v === null ? FieldValue.delete() : v;
        if (Object.keys(upd).length) tx.update(os.ref, upd);
      });
    },
    async getProperty(id) {
      const a = await access(id);
      return a ? toProperty(id, a.p) : null;
    },
    async updateProperty(id, patch) {
      const clean = cleanPropertyPatch(patch);
      const a = await editable(id);
      await a.ref.update({ ...clean, updatedAt: FieldValue.serverTimestamp() });
    },
    async listScenarios(propId) {
      const a = await access(propId);
      if (!a) throw new UserError(MSG.notFound);
      const col = a.ref.collection("scenarios");
      const snap = await col.orderBy("order").get();
      if (!snap.empty) return snap.docs.map(toScenario);
      const ref = col.doc();
      const base = {
        name: "Base",
        input: baseScenarioInput(toProperty(propId, a.p)),
        order: Date.now(),
        updatedAt: FieldValue.serverTimestamp(),
      };
      await ref.set(base);
      return [
        {
          id: ref.id,
          name: base.name,
          input: base.input,
          updated_at: new Date().toISOString(),
        },
      ];
    },
    async saveScenario(propId, sc) {
      const name = cleanScenarioName(sc.name);
      const input = cleanQuickInput(sc.input);
      return db.runTransaction(async (tx) => {
        const a = await editable(propId, tx);
        const col = a.ref.collection("scenarios");
        const all = await tx.get(col);
        const exists = sc.id && all.docs.some((d) => d.id === sc.id);
        if (!exists && all.size >= MAX_SCENARIOS)
          throw new UserError(MSG.maxScen);
        const ref = exists ? col.doc(sc.id!) : col.doc();
        tx.set(
          ref,
          {
            name,
            input,
            updatedAt: FieldValue.serverTimestamp(),
            ...(exists ? {} : { order: Date.now() + all.size }),
          },
          { merge: true },
        );
        return {
          id: ref.id,
          name,
          input,
          updated_at: new Date().toISOString(),
        };
      });
    },
    async deleteScenario(propId, id) {
      await db.runTransaction(async (tx) => {
        const a = await editable(propId, tx);
        const col = a.ref.collection("scenarios");
        const all = await tx.get(col);
        if (all.size <= 1) throw new UserError(MSG.lastScen);
        tx.delete(col.doc(id));
      });
    },
    async getModule(propId, key) {
      const a = await access(propId);
      if (!a) throw new UserError(MSG.notFound);
      const d = await a.ref.collection("modules").doc(key).get();
      const data = d.exists ? d.data()?.data : undefined;
      return (
        data === undefined
          ? structuredClone(MODULE_EMPTY[key])
          : cleanModule(key, data)
      ) as ModuleData[typeof key];
    },
    async saveModule(propId, key, data) {
      const clean = cleanModule(key, data);
      const a = await editable(propId);
      await a.ref.collection("modules").doc(key).set({
        data: clean,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: need().id,
      });
    },
    async listSuppliers(orgId) {
      const u = need();
      const os = await orgs.doc(orgId).get();
      const org = os.data() as OrgDoc | undefined;
      if (!org?.members[u.id]) return [];
      const snap = await os.ref.collection("suppliers").get();
      return snap.docs
        .map((d) => {
          const { updatedAt: _u, ...rest } = d.data();
          void _u;
          return { id: d.id, ...cleanSupplierInput(rest) } as Supplier;
        })
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    },
    async saveSupplier(orgId, raw) {
      const u = need();
      const c = cleanSupplierInput(raw);
      const os = await orgs.doc(orgId).get();
      const org = os.data() as OrgDoc | undefined;
      if (!org || !EDIT_ROLES.includes(org.members[u.id]))
        throw new UserError(NO_PERM);
      const col = os.ref.collection("suppliers");
      const ref = c.id ? col.doc(c.id) : col.doc();
      const { id: _id, ...fields } = c;
      void _id;
      await ref.set({ ...fields, updatedAt: FieldValue.serverTimestamp() });
      return { ...fields, id: ref.id };
    },
    async deleteSupplier(orgId, id) {
      const u = need();
      const os = await orgs.doc(orgId).get();
      const org = os.data() as OrgDoc | undefined;
      if (!org || !EDIT_ROLES.includes(org.members[u.id]))
        throw new UserError(NO_PERM);
      await os.ref.collection("suppliers").doc(id).delete();
    },
  };
}
