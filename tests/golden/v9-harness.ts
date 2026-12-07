/** Roda o motor original do FlipOS v9 (vendor/v9) num sandbox node:vm, para comparar com src/engine. */
import { readFileSync } from "node:fs";
import vm from "node:vm";

const files = ["1-core.js", "2-engine.js", "7-calc.js"].map((f) =>
  readFileSync(`vendor/v9/${f}`, "utf8"),
);

const EXPORT = `
globalThis.__v9 = {
  S, P0, CQ0, newProject, normP, projCalc, viab, mao, breakEven, cqCalc, cqMao, cqBE, ROOM_SETS,
  setOrg(o){ S.orgs[o.id] = o; orgId = o.id; },
  setMe(id){ me = { id, name: "Teste", email: null }; },
};`;

export type V9 = {
  S: { orgs: Record<string, unknown>; projects: Record<string, unknown> };
  P0: Record<string, number | string>;
  CQ0: Record<string, unknown>;
  ROOM_SETS: Record<string, [string, string][]>;
  newProject(
    f: Record<string, unknown>,
  ): Record<string, unknown> & { updatedAt?: number };
  normP<T>(p: T): T;
  projCalc(p: unknown): Record<string, number>;
  viab(p: unknown, o?: unknown): Record<string, number>;
  mao(p: unknown, pc: unknown): number | null;
  breakEven(p: unknown, pc: unknown): number | null;
  cqCalc(c: unknown, o?: unknown): Record<string, number>;
  cqMao(c: unknown): number | null;
  cqBE(c: unknown): number | null;
  setOrg(o: Record<string, unknown>): void;
  setMe(id: string): void;
};

export function loadV9(): V9 {
  const noop = () => {};
  const store = new Map<string, string>();
  const ctx: Record<string, unknown> = {
    console,
    Math,
    JSON,
    Date,
    Object,
    Array,
    String,
    Number,
    Intl,
    isFinite,
    setTimeout: noop,
    clearTimeout: noop,
    document: {
      addEventListener: noop,
      getElementById: () => null,
      activeElement: null,
    },
    window: { addEventListener: noop },
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
    navigator: { userAgent: "node" },
    location: { hash: "" },
  };
  vm.createContext(ctx);
  vm.runInContext(files.join("\n;\n") + EXPORT, ctx, { filename: "v9.js" });
  return ctx.__v9 as V9;
}
