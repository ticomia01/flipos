/** Formatação e leitura de números e datas no padrão brasileiro (porta de 1-core.js do v9). */

const fin = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0;

export function brl(v: number, decimals: 0 | 2 = 0): string {
  return fin(v).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function num(v: number, d = 1): string {
  return fin(v).toLocaleString("pt-BR", { maximumFractionDigits: d });
}

export function pct(v: number | null | undefined): string {
  return v != null && Number.isFinite(v) ? num(v * 100, 1) + "%" : "—";
}

export function kBRL(v: number): string {
  const x = fin(v);
  const a = Math.abs(x);
  if (a >= 1e6)
    return (
      (x / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mi"
    );
  if (a >= 1e3)
    return (
      (x / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 0 }) + " mil"
    );
  return num(x, 0);
}

/** Lê "1.234,56", "R$ 450.000", "12,5%" ou "1234.56". Vazio ou inválido → null. */
export function parseBRL(s: string): number | null {
  let t = String(s ?? "").replace(/R\$|%|\s| /g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (t.includes(".")) {
    const parts = t.split(".");
    const decimal = parts.length === 2 && parts[1].length <= 2;
    if (!decimal) t = parts.join("");
  }
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

export const todayISO = () => new Date().toISOString().slice(0, 10);

const noon = (d: string) => new Date(d + "T12:00:00");

export function fmtDate(iso?: string | null): string {
  return iso ? noon(String(iso).slice(0, 10)).toLocaleDateString("pt-BR") : "—";
}

export function addDays(iso: string, n: number): string {
  const x = noon(iso);
  x.setDate(x.getDate() + (Number(n) || 0));
  return x.toISOString().slice(0, 10);
}

export function addMonths(iso: string, n: number): string {
  const x = noon(iso);
  x.setMonth(x.getMonth() + (Number(n) || 0));
  return x.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((noon(b).getTime() - noon(a).getTime()) / 864e5);
}

export function sum<T>(
  xs: readonly T[] | null | undefined,
  f: (x: T) => unknown,
): number {
  return (xs ?? []).reduce((s, x) => s + (Number(f(x)) || 0), 0);
}

export const round2 = (v: number) => Math.round(v * 100) / 100;
