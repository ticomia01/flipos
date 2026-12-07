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

export type User = { id: string; email: string | null; name: string };
export type Org = {
  id: string;
  name: string;
  plan: "free" | "pro";
  role: string;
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
  created_at: string;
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
}

/** Erro de domínio com mensagem já pronta para o usuário. */
export class UserError extends Error {}
