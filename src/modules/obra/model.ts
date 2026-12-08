import { CATS, FINISH, ROOM_TYPES, type RoomType } from "@/engine/catalog";
import type { Invoice, Item, Project, Room, Task } from "@/engine/types";

/**
 * Módulo Obra: o que fica salvo por imóvel (properties/{id}/modules/obra).
 * Usa os tipos do motor do v9 (cômodos, itens, notas, tarefas) para que
 * `projectCalc()` calcule orçado / comprometido / pago / previsto sem adaptação.
 */

export type DiaryEntry = {
  id: string;
  date: string;
  text: string;
  team?: string;
  weather?: string;
};

export type ObraData = {
  /** Padrão de acabamento da obra (sobrepõe o da conta). "" = usa o da conta. */
  padrao: string;
  /** Data de início (AAAA-MM-DD) */
  start: string;
  rooms: Room[];
  items: Item[];
  invoices: Invoice[];
  tasks: Task[];
  diary: DiaryEntry[];
};

export const OBRA_EMPTY: ObraData = {
  padrao: "",
  start: "",
  rooms: [],
  items: [],
  invoices: [],
  tasks: [],
  diary: [],
};

export const INVOICE_KINDS = ["Nota fiscal", "Recibo", "Sem nota"] as const;
export const PAY_METHODS = [
  "Pix",
  "Boleto",
  "Cartão",
  "Transferência",
  "Dinheiro",
] as const;

/** Monta o Project do motor a partir do imóvel e da obra. */
export function toProject(
  prop: { id: string; name: string; area: number | null; uf: string | null },
  o: ObraData,
): Project {
  return {
    id: prop.id,
    name: prop.name,
    area: prop.area ?? undefined,
    city: prop.uf ?? undefined,
    params: o.padrao ? { padrao: o.padrao } : {},
    rooms: o.rooms,
    items: o.items,
    invoices: o.invoices,
    tasks: o.tasks,
    quotes: [],
    orders: [],
    obraStart: o.start || undefined,
  };
}

/* ---------- limpeza do que chega do navegador ---------- */

const LIM = { rooms: 80, items: 3000, invoices: 2000, tasks: 400, diary: 2000 };
const str = (v: unknown, max = 200) =>
  v == null ? "" : String(v).slice(0, max);
const numOr = (v: unknown, def: number, min = 0, max = 1e9) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : def;
};
const optNum = (v: unknown) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : null;
};
const isDate = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
const id = (v: unknown) => str(v, 64) || crypto.randomUUID();
const arr = <T>(v: unknown, max: number): T[] =>
  Array.isArray(v) ? (v.slice(0, max) as T[]) : [];
const CAT_KEYS = new Set(CATS.map(([k]) => k));

function cleanRoom(r: Room): Room {
  const type = (r.type in ROOM_TYPES ? r.type : "sala") as RoomType;
  const finish =
    r.finish && (r.finish === "herdar" || r.finish in FINISH)
      ? r.finish
      : "herdar";
  const c = r.c ?? {};
  const svc: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.svc ?? {}))
    if (["fazer", "nao", "existente"].includes(v)) svc[str(k, 40)] = v;
  return {
    id: id(r.id),
    type,
    name: str(r.name, 80) || ROOM_TYPES[type],
    w: numOr(r.w, 3, 0, 500),
    l: numOr(r.l, 3, 0, 500),
    h: numOr(r.h, 2.6, 0, 20),
    wet: !!r.wet,
    revH: numOr(r.revH, 0, 0, 20),
    finish,
    state: str(r.state, 20) || "regular",
    openings: arr<NonNullable<Room["openings"]>[number]>(r.openings, 40).map(
      (o) => ({
        id: id(o.id),
        kind: o.kind === "janela" || o.kind === "vao" ? o.kind : "porta",
        w: numOr(o.w, 0.8, 0, 50),
        h: numOr(o.h, 2.1, 0, 20),
        qty: numOr(o.qty, 1, 0, 100),
      }),
    ),
    c: Object.fromEntries(
      (["t", "i", "lz", "ag", "es", "mc", "bc"] as const).map((k) => [
        k,
        numOr(c[k], 0, 0, 1000),
      ]),
    ),
    svc,
    notes: str(r.notes, 2000),
  };
}

function cleanItem(it: Item, roomIds: Set<string>): Item {
  const roomId = it.roomId && roomIds.has(it.roomId) ? it.roomId : null;
  return {
    id: id(it.id),
    roomId,
    ...(it.key ? { key: str(it.key, 40) } : {}),
    cat: CAT_KEYS.has(String(it.cat) as never) ? it.cat : "01",
    desc: str(it.desc, 160),
    uom: str(it.uom, 10) || "un",
    mode: it.mode === "global" ? "global" : "composicao",
    qtyCode: it.qtyCode ? str(it.qtyCode, 30) : null,
    ...(it.autoCode ? { autoCode: str(it.autoCode, 30) } : {}),
    qty: optNum(it.qty) ?? 0,
    mat: optNum(it.mat),
    mo: optNum(it.mo),
    unit: optNum(it.unit),
    perda: it.perda !== false,
    fc: optNum(it.fc),
  };
}

function cleanInvoice(iv: Invoice, itemIds: Set<string>): Invoice {
  return {
    id: id(iv.id),
    supId: iv.supId ? str(iv.supId, 64) : undefined,
    emitName: str(iv.emitName, 120),
    date: isDate(iv.date),
    kind: INVOICE_KINDS.includes(iv.kind as never) ? iv.kind : "Nota fiscal",
    total: numOr(iv.total, 0, 0, 1e10),
    inst: arr<NonNullable<Invoice["inst"]>[number]>(iv.inst, 120).map((i) => ({
      id: id(i.id),
      due: isDate(i.due),
      v: numOr(i.v, 0, 0, 1e10),
      paid: !!i.paid,
      paidAt: isDate(i.paidAt) || null,
      method: PAY_METHODS.includes(i.method as never) ? i.method : "Pix",
    })),
    alloc: arr<NonNullable<Invoice["alloc"]>[number]>(iv.alloc, 200)
      .filter((a) => itemIds.has(a.itemId))
      .map((a) => ({ itemId: a.itemId, v: numOr(a.v, 0, 0, 1e10) })),
  };
}

function cleanTask(t: Task): Task {
  return {
    id: id(t.id),
    name: str(t.name, 120) || "Etapa",
    cat: t.cat ? str(t.cat, 4) : undefined,
    start: isDate(t.start),
    dur: numOr(t.dur, 1, 0, 3650),
    pct: numOr(t.pct, 0, 0, 100),
    deps: arr<string>(t.deps, 20).map((d) => str(d, 64)),
  };
}

export function cleanObra(raw: unknown): ObraData {
  const s = (raw ?? {}) as Partial<ObraData>;
  const rooms = arr<Room>(s.rooms, LIM.rooms).map(cleanRoom);
  const roomIds = new Set(rooms.map((r) => r.id));
  const items = arr<Item>(s.items, LIM.items).map((i) => cleanItem(i, roomIds));
  const itemIds = new Set(items.map((i) => i.id));
  const out: ObraData = {
    padrao: s.padrao && s.padrao in FINISH ? s.padrao : "",
    start: isDate(s.start),
    rooms,
    items,
    invoices: arr<Invoice>(s.invoices, LIM.invoices).map((i) =>
      cleanInvoice(i, itemIds),
    ),
    tasks: arr<Task>(s.tasks, LIM.tasks).map(cleanTask),
    diary: arr<DiaryEntry>(s.diary, LIM.diary).map((d) => ({
      id: id(d.id),
      date: isDate(d.date),
      text: str(d.text, 5000),
      team: str(d.team, 200),
      weather: str(d.weather, 40),
    })),
  };
  // O Firestore recusa `undefined`: a ida e volta pelo JSON tira os campos vazios.
  return JSON.parse(JSON.stringify(out)) as ObraData;
}
