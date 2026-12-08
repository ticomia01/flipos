import {
  isActivePhase,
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

/** Armazenamento em memória do servidor: modo demonstração e testes E2E. Reproduz as regras do banco (isolamento, papéis e limite do grátis). */
type MemOrg = {
  id: string;
  name: string;
  plan: "free" | "pro";
  params: Record<string, number | string>;
  members: Map<string, string>;
};
type Store = {
  orgs: Map<string, MemOrg>;
  props: Map<string, Property>;
  scen: Map<string, Scenario[]>;
  /** chave: `${propId}/${módulo}` */
  mods: Map<string, unknown>;
  /** chave: orgId */
  sups: Map<string, Supplier[]>;
};

const g = globalThis as unknown as { __fliposMem?: Store };
const empty = (): Store => ({
  orgs: new Map(),
  props: new Map(),
  scen: new Map(),
  mods: new Map(),
  sups: new Map(),
});
export const memStore = (): Store => {
  const s = (g.__fliposMem ??= empty());
  s.scen ??= new Map();
  s.mods ??= new Map();
  s.sups ??= new Map();
  return s;
};
export const resetMemStore = () => {
  g.__fliposMem = empty();
};
export const memUserId = (email: string) => "mem:" + email.toLowerCase();

export function memoryBackend(email: string | null): Backend {
  const s = memStore();
  const user: User | null = email
    ? { id: memUserId(email), email, name: email.split("@")[0] }
    : null;
  const need = () => {
    if (!user) throw new UserError("Entre para continuar.");
    return user;
  };
  const roleIn = (orgId: string) => s.orgs.get(orgId)?.members.get(need().id);
  const canEdit = (orgId: string) => EDIT_ROLES.includes(roleIn(orgId) ?? "");
  const checkLimit = (orgId: string, ignoreId?: string) => {
    const o = s.orgs.get(orgId)!;
    if (o.plan !== "free") return;
    const n = [...s.props.values()].filter(
      (p) => p.org_id === orgId && isActivePhase(p.phase) && p.id !== ignoreId,
    ).length;
    if (n >= 1) throw new UserError(MSG.freeLimit);
  };
  const visible = (id: string) => {
    const p = s.props.get(id);
    return p && roleIn(p.org_id) ? p : null;
  };
  const editable = (id: string) => {
    const p = visible(id);
    if (!p) throw new UserError(MSG.notFound);
    if (!canEdit(p.org_id)) throw new UserError(MSG.noPerm);
    return p;
  };
  const scenariosOf = (p: Property) => {
    let list = s.scen.get(p.id);
    if (!list?.length) {
      list = [
        {
          id: crypto.randomUUID(),
          name: "Base",
          input: baseScenarioInput(p),
          updated_at: new Date().toISOString(),
        },
      ];
      s.scen.set(p.id, list);
    }
    return list;
  };
  const clone = <T>(v: T): T => structuredClone(v);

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
            params: { ...o.params },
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
        params: {},
        members: new Map([[u.id, "dono"]]),
      });
      return id;
    },
    async updateOrgParams(orgId, patch) {
      if (!ADMIN_ROLES.includes(roleIn(orgId) ?? ""))
        throw new UserError(MSG.noPerm);
      const o = s.orgs.get(orgId)!;
      for (const [k, v] of Object.entries(cleanParams(patch))) {
        if (v === null) delete o.params[k];
        else o.params[k] = v;
      }
    },
    async listProperties(orgId) {
      if (!roleIn(orgId)) return [];
      return [...s.props.values()]
        .filter((p) => p.org_id === orgId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(clone);
    },
    async createProperty(orgId, input: NewProperty) {
      if (!canEdit(orgId)) throw new UserError(MSG.noPerm);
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
        area: null,
        address: null,
        notes: "",
        created_at: new Date().toISOString(),
      };
      s.props.set(p.id, p);
      return clone(p);
    },
    async setPhase(id, phase: Phase) {
      const p = editable(id);
      if (isActivePhase(phase) && !isActivePhase(p.phase))
        checkLimit(p.org_id, p.id);
      p.phase = phase;
    },
    async getProperty(id) {
      const p = visible(id);
      return p ? clone(p) : null;
    },
    async updateProperty(id, patch) {
      const p = editable(id);
      Object.assign(p, cleanPropertyPatch(patch));
    },
    async listScenarios(propId) {
      const p = visible(propId);
      if (!p) throw new UserError(MSG.notFound);
      return clone(scenariosOf(p));
    },
    async saveScenario(propId, sc) {
      const p = editable(propId);
      const list = scenariosOf(p);
      const name = cleanScenarioName(sc.name);
      const input = cleanQuickInput(sc.input);
      const now = new Date().toISOString();
      const cur = sc.id ? list.find((x) => x.id === sc.id) : undefined;
      if (cur) {
        Object.assign(cur, { name, input, updated_at: now });
        return clone(cur);
      }
      if (list.length >= MAX_SCENARIOS) throw new UserError(MSG.maxScen);
      const n: Scenario = {
        id: crypto.randomUUID(),
        name,
        input,
        updated_at: now,
      };
      list.push(n);
      return clone(n);
    },
    async deleteScenario(propId, id) {
      const p = editable(propId);
      const list = scenariosOf(p);
      if (list.length <= 1) throw new UserError(MSG.lastScen);
      s.scen.set(
        p.id,
        list.filter((x) => x.id !== id),
      );
    },
    async getModule(propId, key) {
      const p = visible(propId);
      if (!p) throw new UserError(MSG.notFound);
      const v = s.mods.get(`${p.id}/${key}`);
      return clone((v ?? MODULE_EMPTY[key]) as ModuleData[typeof key]);
    },
    async saveModule(propId, key, data) {
      const p = editable(propId);
      s.mods.set(`${p.id}/${key}`, cleanModule(key, data));
    },
    async listSuppliers(orgId) {
      if (!roleIn(orgId)) return [];
      return clone(s.sups.get(orgId) ?? []).sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR"),
      );
    },
    async saveSupplier(orgId, raw) {
      if (!canEdit(orgId)) throw new UserError(MSG.noPerm);
      const c = cleanSupplierInput(raw);
      const list = s.sups.get(orgId) ?? [];
      const cur = c.id ? list.find((x) => x.id === c.id) : undefined;
      if (cur) {
        Object.assign(cur, c);
        return clone(cur);
      }
      const n: Supplier = { ...c, id: crypto.randomUUID() };
      list.push(n);
      s.sups.set(orgId, list);
      return clone(n);
    },
    async deleteSupplier(orgId, id) {
      if (!canEdit(orgId)) throw new UserError(MSG.noPerm);
      s.sups.set(
        orgId,
        (s.sups.get(orgId) ?? []).filter((x) => x.id !== id),
      );
    },
  };
}

/** Só para testes: põe alguém numa conta com um papel. */
export function memAddMember(orgId: string, email: string, role: string) {
  memStore().orgs.get(orgId)!.members.set(memUserId(email), role);
}
export function memSetPlan(orgId: string, plan: "free" | "pro") {
  memStore().orgs.get(orgId)!.plan = plan;
}
