import {
  CATS,
  FINISH,
  FINISH_CATS,
  GEN_TPL,
  PERDA_CATS,
  ROOM_DEF,
  ROOM_TYPES,
  type CatKey,
  type RoomType,
} from "./catalog";
import { evalQ } from "./geometry";
import { sum } from "./format";
import { catItem, finishOf, prm, prmN, tplFor } from "./params";
import type {
  CatalogItem,
  Ctx,
  Installment,
  Invoice,
  Item,
  Project,
  Quote,
  Room,
} from "./types";

const has = (v: unknown) => v != null && v !== "";

export function paidRatio(iv: Invoice): number {
  const t = Number(iv.total) || 0;
  if (!t) return 0;
  return Math.min(
    1,
    sum(
      (iv.inst ?? []).filter((i) => i.paid),
      (i) => i.v,
    ) / t,
  );
}

export type ItemCalc = {
  qty: number;
  unit: number;
  matU: number;
  moU: number;
  baseMat: number;
  baseMo: number;
  mult: number;
  fin: string;
  perda: number;
  mat: number;
  mo: number;
  orc: number;
  orc0: number;
  com: number;
  ord: number;
  pend: number;
  billed: number;
  paid: number;
  prev: number;
  dev: number;
  quotes: Quote[];
  room: Room | null;
  off: boolean;
  svc: string | null;
  glob: boolean;
  ci: CatalogItem | null;
  manualQty: boolean;
  manualMat: boolean;
  manualMo: boolean;
  auto: boolean;
};

/** Orçado, comprometido, pago e previsto de um item (porta de itemCalc() do v9). */
export function itemCalc(ctx: Ctx, p: Project, it: Item): ItemCalc {
  const room = it.roomId
    ? ((p.rooms ?? []).find((r) => r.id === it.roomId) ?? null)
    : null;
  const svc = room && it.key ? (room.svc?.[it.key] ?? null) : null;
  const off = !!svc && svc !== "fazer";
  const qty = it.qtyCode ? evalQ(it.qtyCode, room, p) : Number(it.qty) || 0;
  const fin =
    finishOf(room && room.finish !== "herdar" ? room.finish : null) ??
    finishOf(String(prm(ctx, p, "padrao"))) ??
    "intermediario";
  const mult = FINISH_CATS.includes(String(it.cat))
    ? prmN(ctx, p, ("mult_" + fin) as "mult_alto") || FINISH[fin][1]
    : 1;
  const ci = it.key ? catItem(ctx, it.key) : null;
  const moF = ci ? ci.mo : 0.35;
  const baseMat = ci ? ci.p * (1 - ci.mo) * mult : 0;
  const baseMo = ci ? ci.p * ci.mo : 0;
  const glob = it.mode === "global";
  const matU = glob ? 0 : has(it.mat) ? Number(it.mat) : baseMat;
  const moU = glob ? 0 : has(it.mo) ? Number(it.mo) : baseMo;
  const unit = glob ? Number(it.unit) || 0 : matU + moU;
  const perda =
    PERDA_CATS.includes(String(it.cat)) && it.perda !== false
      ? prmN(ctx, p, "perda") / 100
      : 0;
  const bdi = 1 + prmN(ctx, p, "bdi") / 100;
  let mat = glob
    ? qty * unit * (1 - moF) * bdi
    : qty * (1 + perda) * matU * bdi;
  let mo = glob ? qty * unit * moF * bdi : qty * moU * bdi;
  const orc0 = mat + mo;
  const orc = off ? 0 : orc0;
  if (off) {
    mat = 0;
    mo = 0;
  }
  const quotes = (p.quotes ?? []).filter((q) => q.itemId === it.id);
  let ord = 0;
  let pend = 0;
  for (const o of p.orders ?? [])
    for (const a of o.items ?? []) {
      if (a.itemId !== it.id) continue;
      if (o.status === "aprovado" || o.status === "entregue")
        ord += Number(a.v) || 0;
      else if (o.status === "aguardando") pend += Number(a.v) || 0;
    }
  let billed = 0;
  let paid = 0;
  for (const iv of p.invoices ?? []) {
    const pr = paidRatio(iv);
    for (const a of iv.alloc ?? [])
      if (a.itemId === it.id) {
        billed += Number(a.v) || 0;
        paid += (Number(a.v) || 0) * pr;
      }
  }
  const com = Math.max(ord, billed);
  const prev = has(it.fc) ? Number(it.fc) : Math.max(orc, com, paid);
  return {
    qty,
    unit,
    matU,
    moU,
    baseMat,
    baseMo,
    mult,
    fin,
    perda,
    mat,
    mo,
    orc,
    orc0,
    com,
    ord,
    pend,
    billed,
    paid,
    prev,
    dev: prev - orc,
    quotes,
    room,
    off,
    svc,
    glob,
    ci,
    manualQty: !it.qtyCode,
    manualMat: has(it.mat),
    manualMo: has(it.mo),
    auto: !!it.qtyCode,
  };
}

export type InstRow = {
  iv: Invoice;
  i: Installment;
  due?: string;
  v: number;
  paid: boolean;
  paidAt?: string | null;
  sup: string;
};
export type CalcRow = { it: Item; c: ItemCalc; abc?: "A" | "B" | "C" };
type Agg = { orc: number; prev: number; paid: number };

export type ProjectCalc = {
  items: CalcRow[];
  orc: number;
  com: number;
  paid: number;
  prev: number;
  mat: number;
  mo: number;
  contRes: number;
  obra: number;
  byCat: ({
    k: CatKey;
    n: string;
    com: number;
    mat: number;
    mo: number;
  } & Agg)[];
  byRoom: ({ id: string | null; n: string; n_items: number } & Agg)[];
  missingQ: CalcRow[];
  phys: number;
  fin: number;
  inst: InstRow[];
  openInst: InstRow[];
  overdue: InstRow[];
  pendOrders: NonNullable<Project["orders"]>;
  over: CalcRow[];
  noNF: number;
};

/** Totais do orçamento de obra (porta de projCalc() do v9, sem o cache escondido). */
export function projectCalc(ctx: Ctx, p: Project): ProjectCalc {
  const items: CalcRow[] = (p.items ?? []).map((it) => ({
    it,
    c: itemCalc(ctx, p, it),
  }));
  const orc = sum(items, (x) => x.c.orc);
  const com = sum(items, (x) => x.c.com);
  const paid = sum(items, (x) => x.c.paid);
  const prev = sum(items, (x) => x.c.prev);
  const mat = sum(items, (x) => x.c.mat);
  const mo = sum(items, (x) => x.c.mo);
  const contRes =
    (sum(items, (x) => Math.max(0, x.c.orc - x.c.com)) * prmN(ctx, p, "cont")) /
    100;
  const sorted = [...items].sort((a, b) => b.c.prev - a.c.prev);
  let acc = 0;
  for (const x of sorted) {
    acc += x.c.prev;
    const f = acc / (prev || 1);
    x.abc = f <= 0.8 || x === sorted[0] ? "A" : f <= 0.95 ? "B" : "C";
  }
  const minQ = prmN(ctx, p, "minQuotes") || 3;
  const missingQ = sorted.filter(
    (x) =>
      x.abc === "A" && !x.c.off && x.c.com === 0 && x.c.quotes.length < minQ,
  );
  const byCat = CATS.map(([k, n]) => {
    const xs = items.filter((x) => x.it.cat === k);
    return {
      k,
      n,
      orc: sum(xs, (x) => x.c.orc),
      prev: sum(xs, (x) => x.c.prev),
      paid: sum(xs, (x) => x.c.paid),
      com: sum(xs, (x) => x.c.com),
      mat: sum(xs, (x) => x.c.mat),
      mo: sum(xs, (x) => x.c.mo),
    };
  }).filter((x) => x.orc || x.prev);
  const byRoom = [
    ...(p.rooms ?? []).map((r) => ({ id: r.id as string | null, n: r.name })),
    { id: null, n: "Geral do projeto" },
  ].map((r) => {
    const xs = items.filter((x) => (x.it.roomId || null) === r.id);
    return {
      ...r,
      orc: sum(xs, (x) => x.c.orc),
      prev: sum(xs, (x) => x.c.prev),
      paid: sum(xs, (x) => x.c.paid),
      n_items: xs.length,
    };
  });
  const tasks = p.tasks ?? [];
  const tdur = sum(tasks, (t) => t.dur);
  const phys = tdur
    ? sum(
        tasks,
        (t) => (Number(t.dur) || 0) * Math.min(100, Number(t.pct) || 0),
      ) /
      tdur /
      100
    : 0;
  const inst: InstRow[] = [];
  for (const iv of p.invoices ?? [])
    for (const i of iv.inst ?? [])
      inst.push({
        iv,
        i,
        due: i.due || iv.date,
        v: Number(i.v) || 0,
        paid: !!i.paid,
        paidAt: i.paidAt,
        sup: (iv.supId && ctx.supplierName?.(iv.supId)) || iv.emitName || "—",
      });
  const openInst = inst
    .filter((x) => !x.paid)
    .sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  const overdue = openInst.filter((x) => x.due && x.due < ctx.today);
  return {
    items,
    orc,
    com,
    paid,
    prev,
    mat,
    mo,
    contRes,
    obra: prev + contRes,
    byCat,
    byRoom,
    missingQ,
    phys,
    fin: prev ? paid / prev : 0,
    inst,
    openInst,
    overdue,
    pendOrders: (p.orders ?? []).filter((o) => o.status === "aguardando"),
    over: items.filter((x) => x.c.dev > 0.5),
    noNF: sum(
      (p.invoices ?? []).filter((i) => i.kind === "Sem nota"),
      (i) => i.total,
    ),
  };
}

/* ---------- fábricas ---------- */

export type MakeId = () => string;
const defaultId: MakeId = () => crypto.randomUUID();

export function newRoom(
  type: RoomType,
  name?: string,
  makeId: MakeId = defaultId,
): Room {
  const d = ROOM_DEF[type] ?? ROOM_DEF.sala;
  const r: Room = {
    id: makeId(),
    type,
    name: name || ROOM_TYPES[type],
    w: d.w,
    l: d.l,
    h: 2.6,
    wet: !!d.wet,
    revH: d.revH || 0,
    finish: "herdar",
    state: "regular",
    openings: [],
    c: {
      t: d.t || 0,
      i: d.i || 0,
      lz: d.lz || 0,
      ag: d.ag || 0,
      es: d.es || 0,
      mc: d.mc || 0,
      bc: d.bc || 0,
    },
    svc: {},
    photos: [],
    notes: "",
  };
  const ops = r.openings!;
  if (!["fachada", "circulacao", "varanda"].includes(type))
    ops.push({
      id: makeId(),
      kind: "porta",
      w: type === "banheiro" || type === "servico" ? 0.7 : 0.8,
      h: 2.1,
      qty: 1,
    });
  if (["quarto", "sala", "cozinha"].includes(type))
    ops.push({
      id: makeId(),
      kind: "janela",
      w: type === "sala" ? 2 : 1.5,
      h: 1.2,
      qty: 1,
    });
  if (type === "banheiro")
    ops.push({ id: makeId(), kind: "janela", w: 0.6, h: 0.6, qty: 1 });
  if (type === "varanda")
    ops.push({ id: makeId(), kind: "vao", w: 2.4, h: 2.2, qty: 1 });
  return r;
}

export function mkItem(
  ctx: Ctx,
  key: string,
  code: string,
  roomId: string | null,
  makeId: MakeId = defaultId,
): Item {
  const c = catItem(ctx, key)!;
  return {
    id: makeId(),
    roomId,
    key,
    cat: c.cat,
    desc: c.desc,
    uom: c.unit,
    mode: "composicao",
    qtyCode: code,
    autoCode: code,
  };
}

export function tplItems(
  ctx: Ctx,
  room: Room,
  makeId: MakeId = defaultId,
): Item[] {
  return tplFor(ctx, room.type)
    .filter(([k]) => catItem(ctx, k))
    .map(([k, code]) => mkItem(ctx, k, code, room.id, makeId));
}

export function genItems(ctx: Ctx, makeId: MakeId = defaultId): Item[] {
  return GEN_TPL.filter(([k]) => catItem(ctx, k)).map(([k, code]) =>
    mkItem(ctx, k, code, null, makeId),
  );
}
