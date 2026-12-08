import { P0, QUICK_DEFAULTS, type QuickInput } from "@/engine";
import { GOALS_DEFAULT } from "@/engine/verdict";
import { AVALIAR_EMPTY, cleanAvaliar } from "@/modules/avaliar/diligence";
import { cleanObra, OBRA_EMPTY } from "@/modules/obra/model";
import { cleanSupplier } from "@/modules/obra/suppliers";
import {
  KINDS,
  MODALITIES,
  OBJECTIVES,
  UserError,
  type ModuleData,
  type ModuleKey,
  type PropertyPatch,
  type Supplier,
} from "./types";

/** Validação compartilhada pelos dois backends: o que chega do navegador nunca é gravado cru. */

export const PARAM_KEYS = new Set<string>([
  ...Object.keys(P0),
  ...Object.keys(GOALS_DEFAULT).map((k) => "goal_" + k),
]);

export function cleanParams(
  patch: Record<string, unknown>,
): Record<string, number | string | null> {
  const out: Record<string, number | string | null> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (!PARAM_KEYS.has(k)) continue;
    if (v === null || v === "") {
      out[k] = null;
      continue;
    }
    const ref = (P0 as Record<string, unknown>)[k];
    if (typeof ref === "string") {
      out[k] = String(v).slice(0, 40);
      continue;
    }
    const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
    if (!Number.isFinite(n) || n < 0 || n > 1e9)
      throw new UserError("Valor inválido em " + k + ".");
    out[k] = n;
  }
  return out;
}

/** Mantém só os campos conhecidos do cenário, com o tipo do padrão. */
export function cleanQuickInput(input: unknown): QuickInput {
  const src = (input ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...QUICK_DEFAULTS };
  for (const [k, def] of Object.entries(QUICK_DEFAULTS)) {
    if (!(k in src)) continue;
    const v = src[k];
    if (typeof def === "boolean") out[k] = Boolean(v);
    else if (typeof def === "string") out[k] = String(v ?? "").slice(0, 200);
    else if (def === null || typeof def === "number") {
      if (v === null || v === "" || v === undefined) {
        out[k] = def === null ? null : 0;
        continue;
      }
      const n = Number(v);
      out[k] = Number.isFinite(n) ? n : def;
    }
  }
  return out as QuickInput;
}

export function cleanPropertyPatch(p: PropertyPatch): PropertyPatch {
  const out: PropertyPatch = {};
  if (p.name !== undefined) {
    const n = p.name.trim().slice(0, 160);
    if (!n) throw new UserError("Dê um nome para o imóvel.");
    out.name = n;
  }
  if (p.kind !== undefined) {
    if (!(p.kind in KINDS)) throw new UserError("Tipo inválido.");
    out.kind = p.kind;
  }
  if (p.objective !== undefined) {
    if (!(p.objective in OBJECTIVES)) throw new UserError("Objetivo inválido.");
    out.objective = p.objective;
  }
  if (p.modality !== undefined) {
    if (!(p.modality in MODALITIES))
      throw new UserError("Modalidade inválida.");
    out.modality = p.modality;
  }
  for (const k of ["city", "uf", "address"] as const)
    if (p[k] !== undefined) out[k] = p[k]?.trim().slice(0, 200) || null;
  if (p.notes !== undefined) out.notes = String(p.notes).slice(0, 20000);
  if (p.area !== undefined) {
    if (p.area === null) out.area = null;
    else {
      const n = Number(p.area);
      if (!Number.isFinite(n) || n <= 0 || n > 1e6)
        throw new UserError("Área inválida.");
      out.area = n;
    }
  }
  return out;
}

export function cleanScenarioName(name: string): string {
  const n = String(name ?? "")
    .trim()
    .slice(0, 60);
  if (!n) throw new UserError("Dê um nome para o cenário.");
  return n;
}

export const MAX_SCENARIOS = 8;
export const MSG = {
  noPerm: "Você não tem permissão para isso nesta conta.",
  notFound: "Imóvel não encontrado.",
  maxScen: "Limite de 8 cenários por imóvel.",
  lastScen: "O imóvel precisa de pelo menos um cenário.",
  freeLimit:
    "O plano grátis permite 1 imóvel ativo. Arquive um imóvel vendido ou descartado, ou passe para o Pro.",
};
export const ADMIN_ROLES = ["dono", "admin"];
export const EDIT_ROLES = [
  "dono",
  "admin",
  "gestor",
  "comprador",
  "financeiro",
];

/** Primeiro cenário de um imóvel, já com objetivo, modalidade e área dele. */
export function baseScenarioInput(p: {
  objective: string;
  modality: string;
  area: number | null;
  uf: string | null;
}): QuickInput {
  return cleanQuickInput({
    ...QUICK_DEFAULTS,
    obj: p.objective,
    mod: p.modality,
    ...(p.area ? { area: p.area } : {}),
    ...(p.uf === "DF" || p.uf === "SP"
      ? { uf: p.uf }
      : p.uf
        ? { uf: "Outra" }
        : {}),
  });
}

/* ---------- módulos do imóvel e fornecedores ---------- */

export const MODULE_EMPTY: ModuleData = {
  avaliar: AVALIAR_EMPTY,
  obra: OBRA_EMPTY,
};
const CLEANERS: { [K in ModuleKey]: (raw: unknown) => ModuleData[K] } = {
  avaliar: cleanAvaliar,
  obra: cleanObra,
};
export const isModuleKey = (k: unknown): k is ModuleKey =>
  typeof k === "string" && k in CLEANERS;

export function cleanModule<K extends ModuleKey>(
  key: K,
  raw: unknown,
): ModuleData[K] {
  if (!isModuleKey(key)) throw new UserError("Módulo desconhecido.");
  return CLEANERS[key](raw) as ModuleData[K];
}

export function cleanSupplierInput(raw: Partial<Supplier>) {
  const s = cleanSupplier(raw);
  if (!s.name) throw new UserError("Dê um nome para o fornecedor.");
  return s;
}
