export const PHASES = {
  oportunidade: "Oportunidade",
  analise: "Em análise",
  negociacao: "Em negociação / arremate",
  comprado: "Comprado",
  obra: "Em obra",
  venda: "À venda",
  vendido: "Vendido",
  descartado: "Descartado",
} as const;
export type Phase = keyof typeof PHASES;
export const isActivePhase = (p: Phase) =>
  p !== "vendido" && p !== "descartado";

export const KINDS = {
  apartamento: "Apartamento",
  casa: "Casa",
  lote: "Lote",
  sala: "Sala",
  loja: "Loja",
  galpao: "Galpão",
  rural: "Rural",
} as const;
export type Kind = keyof typeof KINDS;

export const OBJECTIVES = {
  flip: "Comprar, reformar e vender",
  comprar_morar: "Comprar e reformar para morar",
  reformar_morar: "Só reformar para morar",
} as const;
export type ObjectiveKey = keyof typeof OBJECTIVES;

export const MODALITIES = {
  mercado: "Mercado",
  venda_direta: "Venda direta de banco",
  leilao_extra: "Leilão extrajudicial",
  leilao_judicial: "Leilão judicial",
} as const;
export type ModalityKey = keyof typeof MODALITIES;

import type { QuickInput } from "@/engine/quick";
import type { AvaliarData } from "@/modules/avaliar/diligence";
import type { ObraData } from "@/modules/obra/model";
import type { Supplier } from "@/modules/obra/suppliers";

/** Módulos guardados por imóvel (properties/{id}/modules/{chave}). */
export type ModuleData = { avaliar: AvaliarData; obra: ObraData };
export type ModuleKey = keyof ModuleData;
export type { Supplier };

export type User = { id: string; email: string | null; name: string };
export type Org = {
  id: string;
  name: string;
  plan: "free" | "pro";
  role: string;
  params: Record<string, number | string>;
};
export type Property = {
  id: string;
  org_id: string;
  name: string;
  kind: Kind;
  city: string | null;
  uf: string | null;
  objective: ObjectiveKey;
  modality: ModalityKey;
  phase: Phase;
  area: number | null;
  address: string | null;
  notes: string;
  created_at: string;
};
export type PropertyPatch = Partial<
  Pick<
    Property,
    | "name"
    | "kind"
    | "city"
    | "uf"
    | "address"
    | "area"
    | "objective"
    | "modality"
    | "notes"
  >
>;
export type Scenario = {
  id: string;
  name: string;
  input: QuickInput;
  updated_at: string;
};
export type NewProperty = Pick<
  Property,
  "name" | "kind" | "objective" | "modality"
> & { city?: string; uf?: string };

/** Tudo que as telas precisam do servidor. Duas implementações: Firestore (produção) e memória (demo e testes E2E). */
export interface Backend {
  readonly mode: "firestore" | "memory";
  getUser(): Promise<User | null>;
  myOrgs(): Promise<Org[]>;
  createOrg(name: string): Promise<string>;
  listProperties(orgId: string): Promise<Property[]>;
  createProperty(orgId: string, input: NewProperty): Promise<Property>;
  setPhase(id: string, phase: Phase): Promise<void>;
  /** Só dono/admin. `null` apaga a chave (volta ao padrão). */
  updateOrgParams(
    orgId: string,
    patch: Record<string, number | string | null>,
  ): Promise<void>;
  /** null quando não existe ou o usuário não pode ver. */
  getProperty(id: string): Promise<Property | null>;
  updateProperty(id: string, patch: PropertyPatch): Promise<void>;
  /** Cria o cenário "Base" na primeira leitura. */
  listScenarios(propId: string): Promise<Scenario[]>;
  saveScenario(
    propId: string,
    s: { id?: string; name: string; input: QuickInput },
  ): Promise<Scenario>;
  deleteScenario(propId: string, id: string): Promise<void>;
  /** Dados de um módulo do imóvel; o valor vazio do módulo se ainda não existe. */
  getModule<K extends ModuleKey>(
    propId: string,
    key: K,
  ): Promise<ModuleData[K]>;
  /** Grava o módulo inteiro (já limpo pelo validate). */
  saveModule<K extends ModuleKey>(
    propId: string,
    key: K,
    data: ModuleData[K],
  ): Promise<void>;
  listSuppliers(orgId: string): Promise<Supplier[]>;
  /** Cria (sem id) ou atualiza. Só quem edita na conta. */
  saveSupplier(orgId: string, s: Partial<Supplier>): Promise<Supplier>;
  deleteSupplier(orgId: string, id: string): Promise<void>;
}

/** Erro de domínio com mensagem já pronta para o usuário. */
export class UserError extends Error {}
