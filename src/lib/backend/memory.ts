import {
  isActivePhase,
  UserError,
  type Backend,
  type NewProperty,
  type Org,
  type Phase,
  type Property,
  type User,
} from "./types";

/** Armazenamento em memória do servidor: modo demonstração e testes E2E. Reproduz as regras do banco (isolamento e limite do grátis). */
type Store = {
  orgs: Map<
    string,
    {
      id: string;
      name: string;
      plan: "free" | "pro";
      members: Map<string, string>;
    }
  >;
  props: Map<string, Property>;
};

const g = globalThis as unknown as { __fliposMem?: Store };
export const memStore = (): Store =>
  (g.__fliposMem ??= { orgs: new Map(), props: new Map() });
export const resetMemStore = () => {
  g.__fliposMem = { orgs: new Map(), props: new Map() };
};

const LIMIT_MSG =
  "O plano grátis permite 1 imóvel ativo. Arquive um imóvel vendido ou descartado, ou passe para o Pro.";

export function memoryBackend(email: string | null): Backend {
  const s = memStore();
  const user: User | null = email
    ? { id: "mem:" + email.toLowerCase(), email, name: email.split("@")[0] }
    : null;
  const need = () => {
    if (!user) throw new UserError("Entre para continuar.");
    return user;
  };
  const roleIn = (orgId: string) => s.orgs.get(orgId)?.members.get(need().id);
  const checkLimit = (orgId: string, ignoreId?: string) => {
    const o = s.orgs.get(orgId)!;
    if (o.plan !== "free") return;
    const n = [...s.props.values()].filter(
      (p) => p.org_id === orgId && isActivePhase(p.phase) && p.id !== ignoreId,
    ).length;
    if (n >= 1) throw new UserError(LIMIT_MSG);
  };
  return {
    mode: "memory",
    async getUser() {
      return user;
    },
    async myOrgs() {
      const u = need();
      return [...s.orgs.values()]
        .filter((o) => o.members.has(u.id))
        .map(
          (o): Org => ({
            id: o.id,
            name: o.name,
            plan: o.plan,
            role: o.members.get(u.id)!,
          }),
        );
    },
    async createOrg(name) {
      const u = need();
      const n = name.trim();
      if (!n) throw new UserError("Dê um nome para a conta.");
      const id = crypto.randomUUID();
      s.orgs.set(id, {
        id,
        name: n,
        plan: "free",
        members: new Map([[u.id, "dono"]]),
      });
      return id;
    },
    async listProperties(orgId) {
      if (!roleIn(orgId)) return [];
      return [...s.props.values()]
        .filter((p) => p.org_id === orgId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async createProperty(orgId, input: NewProperty) {
      const r = roleIn(orgId);
      if (!r || ["socio", "contador", "empreiteiro"].includes(r))
        throw new UserError("Você não tem permissão para isso nesta conta.");
      if (!input.name.trim()) throw new UserError("Dê um nome para o imóvel.");
      checkLimit(orgId);
      const p: Property = {
        id: crypto.randomUUID(),
        org_id: orgId,
        name: input.name.trim(),
        kind: input.kind,
        city: input.city ?? null,
        uf: input.uf ?? null,
        objective: input.objective,
        modality: input.modality,
        phase: "oportunidade",
        created_at: new Date().toISOString(),
      };
      s.props.set(p.id, p);
      return p;
    },
    async setPhase(id, phase: Phase) {
      const p = s.props.get(id);
      if (!p || !roleIn(p.org_id))
        throw new UserError("Imóvel não encontrado.");
      if (isActivePhase(phase) && !isActivePhase(p.phase))
        checkLimit(p.org_id, p.id);
      p.phase = phase;
    },
  };
}
