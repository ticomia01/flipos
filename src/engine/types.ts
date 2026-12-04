import type {
  CatKey,
  FinishKey,
  Modality,
  RoomType,
  Structure,
} from "./catalog";

/** Modelo de dados do motor. Nomes de campo iguais aos do v9 para os testes de ouro. */

export type CatalogItem = {
  key: string;
  desc: string;
  unit: string;
  cat: CatKey;
  p: number;
  mo: number;
};

export type Ctx = {
  orgParams: Record<string, number | string | null | undefined>;
  catalogOverrides: Record<
    string,
    number | { p?: number | string | null; mo?: number | string | null }
  >;
  customCatalog: CatalogItem[];
  templates?: Partial<Record<RoomType, [string, string][]>>;
  today: string;
  supplierName?: (id: string) => string | undefined;
};

export type OpeningKind = "porta" | "janela" | "vao";
export type Opening = {
  id: string;
  kind: OpeningKind;
  w: number;
  h: number;
  qty?: number;
};

export type RoomCounts = {
  t?: number;
  i?: number;
  lz?: number;
  ag?: number;
  es?: number;
  mc?: number;
  bc?: number;
};

export type Room = {
  id: string;
  type: RoomType;
  name: string;
  w: number;
  l: number;
  h?: number;
  wet?: boolean;
  revH?: number;
  finish?: FinishKey | "herdar" | "medio";
  state?: string;
  openings?: Opening[];
  c?: RoomCounts;
  /** serviço por item do catálogo: "fazer" | "nao" | "existente" */
  svc?: Record<string, string>;
  photos?: unknown[];
  notes?: string;
};

export type Item = {
  id: string;
  roomId?: string | null;
  key?: string;
  cat: CatKey | string;
  desc?: string;
  uom?: string;
  mode?: "composicao" | "global";
  qtyCode?: string | null;
  autoCode?: string;
  qty?: number | string;
  mat?: number | string | null;
  mo?: number | string | null;
  unit?: number | string | null;
  perda?: boolean;
  /** previsão manual (forecast) */
  fc?: number | string | null;
};

export type Quote = {
  id: string;
  itemId: string;
  supId?: string;
  value?: number;
  date?: string;
  accepted?: boolean;
};
export type OrderStatus =
  | "aguardando"
  | "aprovado"
  | "entregue"
  | "recusado"
  | "cancelado";
export type Order = {
  id: string;
  supId?: string;
  date?: string;
  status: OrderStatus | string;
  items?: { itemId: string; v: number }[];
  total?: number;
};
export type Installment = {
  id: string;
  due?: string;
  v: number;
  paid?: boolean;
  paidAt?: string | null;
  method?: string;
};
export type Invoice = {
  id: string;
  supId?: string;
  emitName?: string;
  date?: string;
  kind?: string;
  total: number;
  inst?: Installment[];
  alloc?: { itemId: string; v: number }[];
};
export type Task = {
  id: string;
  name: string;
  cat?: string;
  start?: string;
  dur: number;
  pct?: number;
  deps?: string[];
};

export type Deal = {
  mod?: Modality;
  vend?: "PF" | "PJ";
  novo?: boolean;
  ocup?: boolean;
  price?: number;
  arv?: number;
  valRef?: number;
  leil?: number | string | null;
  cart?: number | string | null;
  adv?: number | string | null;
  deb?: number;
  corrC?: number;
  desocC?: number;
  desocM?: number;
  obraMonths?: number;
  vendaM?: number;
  finPct?: number;
  juros?: number | string | null;
  iptu?: number;
  condo?: number;
  util?: number;
  seguro?: number;
  socios?: number;
  mesesDist?: number;
  isUnico?: boolean;
  is180?: boolean;
  soldPrev?: number;
  acqDate?: string;
  [k: string]: unknown;
};

export type Sale = {
  finalPrice?: number;
  escrituraDate?: string;
  comps?: unknown[];
  proposals?: unknown[];
};

export type Project = {
  id: string;
  name: string;
  type?: string;
  city?: "DF" | "SP" | "Outra" | string;
  area?: number;
  structure?: Structure;
  params?: Record<string, number | string | null | undefined>;
  rooms?: Room[];
  items?: Item[];
  quotes?: Quote[];
  orders?: Order[];
  invoices?: Invoice[];
  tasks?: Task[];
  deal?: Deal;
  sale?: Sale;
  obraStart?: string;
};
