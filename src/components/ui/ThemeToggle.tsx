"use client";
import { useSyncExternalStore } from "react";
import { applyTheme, THEME_KEY, type ThemeChoice } from "./theme";

const OPTS: [ThemeChoice, string][] = [
  ["light", "Claro"],
  ["dark", "Escuro"],
  ["auto", "Auto"],
];

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = (): ThemeChoice => {
  const s =
    typeof localStorage === "undefined"
      ? null
      : localStorage.getItem(THEME_KEY);
  return s === "light" || s === "dark" ? s : "auto";
};

export function ThemeToggle() {
  const t = useSyncExternalStore(subscribe, read, () => "auto" as ThemeChoice);
  return (
    <div role="radiogroup" aria-label="Tema" className="flex gap-3 text-[13px]">
      {OPTS.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={t === k}
          className="mini"
          style={
            t === k
              ? undefined
              : { color: "var(--mid)", borderColor: "transparent" }
          }
          onClick={() => {
            applyTheme(k);
            listeners.forEach((fn) => fn());
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
