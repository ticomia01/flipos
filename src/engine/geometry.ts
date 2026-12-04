import { sum } from "./format";
import type { Project, Room } from "./types";

export type Geo = {
  A: number;
  P: number;
  W: number;
  WR: number;
  WP: number;
  RD: number;
  PO: number;
  JA: number;
  O: number;
  h: number;
};

/** Geometria do cômodo (porta de geo() do v9). */
export function geo(r: Room): Geo {
  const w = Number(r.w) || 0;
  const l = Number(r.l) || 0;
  const h = Number(r.h) || 2.6;
  const A = w * l;
  const P = 2 * (w + l);
  const ops = r.openings ?? [];
  const O = sum(
    ops,
    (o) => (Number(o.w) || 0) * (Number(o.h) || 0) * (Number(o.qty) || 1),
  );
  const doorsW = sum(
    ops.filter((o) => o.kind === "porta" || o.kind === "vao"),
    (o) => (Number(o.w) || 0) * (Number(o.qty) || 1),
  );
  const W = Math.max(0, P * h - O);
  const rh = r.wet ? Math.min(Number(r.revH) || h, h) : 0;
  const WR = r.wet ? Math.max(0, P * rh - O * (rh / h)) : 0;
  const WP = Math.max(0, W - WR);
  const RD = Math.max(0, P - doorsW);
  const PO = sum(
    ops.filter((o) => o.kind === "porta"),
    (o) => Number(o.qty) || 1,
  );
  const JA = sum(
    ops.filter((o) => o.kind === "janela"),
    (o) => Number(o.qty) || 1,
  );
  return { A, P, W, WR, WP, RD, PO, JA, O, h };
}

const GEO_CODES = ["A", "P", "W", "WR", "WP", "RD", "PO", "JA"] as const;

/** Quantidade a partir do código ("A", "WR*1.2", "TA", "PT"...), arredondada a 2 casas. */
export function evalQ(
  code: string | null | undefined,
  r: Room | null | undefined,
  p: Pick<Project, "area" | "rooms">,
): number {
  if (!code) return 0;
  const [b, kRaw] = String(code).split("*");
  let k = kRaw != null && kRaw !== "" ? Number(kRaw) : 1;
  if (!Number.isFinite(k)) k = 1;
  const c = r?.c ?? {};
  let v = 0;
  if (b === "TA") v = Number(p.area) || sum(p.rooms ?? [], (x) => geo(x).A);
  else if ((GEO_CODES as readonly string[]).includes(b))
    v = r ? geo(r)[b as (typeof GEO_CODES)[number]] : 0;
  else if (b === "PT") v = (Number(c.t) || 0) + (Number(c.i) || 0);
  else if (b === "LZ") v = Number(c.lz) || 0;
  else if (b === "HA") v = (Number(c.ag) || 0) + (Number(c.es) || 0);
  else if (b === "MC") v = Number(c.mc) || 0;
  else if (b === "BC") v = Number(c.bc) || 0;
  else v = Number(b) || 0;
  return Math.round(v * k * 100) / 100;
}
