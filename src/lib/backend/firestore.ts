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
  type User,
} from "./types";

/**
 * Backend no Firestore. Todas as escritas passam por aqui (Admin SDK, no servidor), em transações
 * que conferem o papel do usuário e o limite do plano. As regras do Firestore só liberam leitura a membros.
 *
 * orgs/{orgId}: name, plan, params, modules, createdBy, createdAt, members {uid: papel}, memberIds [uid]
 * properties/{id}: orgId, name, kind, city, uf, objective, modality, phase, data, createdBy, createdAt, updatedAt, guests {uid: papel}, guestIds [uid]
 */

export const EDIT_ROLES = [
  "dono",
  "admin",
  "gestor",
  "comprador",
  "financeiro",
];
const ACTIVE = (Object.keys(PHASES) as Phase[]).filter(isActivePhase);
const FREE_LIMIT =
  "O plano grátis permite 1 imóvel ativo. Arquive um imóvel vendido ou descartado, ou passe para o Pro.";
const NO_PERM = "Você não tem permissão para isso nesta conta.";

type OrgDoc = {
  name: string;
  plan: "free" | "pro";
  members: Record<string, string>;
  memberIds: string[];
};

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
  created_at:
    d.createdAt?.toDate?.().toISOString?.() ?? String(d.createdAt ?? ""),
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
  };
}
