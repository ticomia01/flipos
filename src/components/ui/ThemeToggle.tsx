"use client";
import { useEffect, useState } from "react";
import { applyTheme, THEME_KEY, type ThemeChoice } from "./theme";

const OPTS: [ThemeChoice, string][] = [
  ["light", "Claro"],
  ["dark", "Escuro"],
  ["auto", "Auto"],
];

export function ThemeToggle() {
  const [t, setT] = useState<ThemeChoice>("auto");
  useEffect(() => {
    const s = localStorage.getItem(THEME_KEY);
    if (s === "light" || s === "dark") setT(s);
  }, []);
  return (
    <div role="radiogroup" aria-label="Tema" className="flex gap-3 text-[13px]">
      {OPTS.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={t === k}
          className={t === k ? "mini" : "mini d"}
          style={t === k ? undefined : { color: "var(--mid)", borderColor: "transparent" }}
          onClick={() => {
            setT(k);
            applyTheme(k);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
