"use client";
import type { ProjectCalc } from "@/engine/budget";
import type { Ctx } from "@/engine/types";
import type { ObraData, Supplier } from "@/modules/obra";

/** O que toda aba da obra recebe. `set` aplica uma mudança ao rascunho. */
export type TabProps = {
  o: ObraData;
  set: (fn: (o: ObraData) => ObraData) => void;
  ro: boolean;
  ctx: Ctx;
  pc: ProjectCalc;
  suppliers: Supplier[];
};

export const newId = () => crypto.randomUUID();

/** Troca um elemento da lista pelo id. */
export function patchById<T extends { id: string }>(
  list: T[],
  id: string,
  patch: Partial<T>,
): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

export const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function NumIn({
  v,
  on,
  label,
  ro,
  step = "any",
  w = 70,
}: {
  v: number | undefined;
  on: (n: number) => void;
  label: string;
  ro?: boolean;
  step?: string;
  w?: number;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      aria-label={label}
      className="n"
      style={{ width: w }}
      step={step}
      min={0}
      disabled={ro}
      value={v ?? 0}
      onChange={(e) => on(Number(e.target.value) || 0)}
    />
  );
}
