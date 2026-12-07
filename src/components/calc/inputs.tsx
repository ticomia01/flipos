"use client";
import { useState } from "react";
import { num, parseBRL } from "@/engine/format";
import type { QuickInput } from "@/engine/quick";

export type Bind = {
  v: QuickInput;
  set: (patch: Partial<QuickInput>) => void;
  readOnly?: boolean;
  idp: string;
};

/** Campos que aceitam vazio e então usam o valor automático. */
const NULLABLE = new Set<keyof QuickInput>([
  "leil",
  "itbi",
  "cart",
  "adv",
  "cub",
  "valRef",
  "vMenor",
  "vMaior",
  "vAtual",
]);

const show = (v: unknown) => {
  if (v === null || v === undefined || v === "") return "";
  const n = Number(v);
  if (!Number.isFinite(n)) return "";
  return num(n, Number.isInteger(n) ? 0 : 2);
};

/** Número em pt-BR que recalcula a cada tecla. Apagar o campo nunca vira NaN. */
export function NumF({
  b,
  k,
  label,
  ph,
  full,
}: {
  b: Bind;
  k: keyof QuickInput;
  label: string;
  ph?: string | number;
  full?: boolean;
}) {
  const [text, setText] = useState<string | null>(null);
  const id = `${b.idp}_${k}`;
  return (
    <div className={full ? "full" : undefined}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        disabled={b.readOnly}
        value={text ?? show(b.v[k])}
        placeholder={ph === undefined ? undefined : String(ph)}
        onFocus={() => setText(show(b.v[k]))}
        onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseBRL(e.target.value);
          b.set({
            [k]: n ?? (NULLABLE.has(k) ? null : 0),
          } as Partial<QuickInput>);
        }}
      />
    </div>
  );
}

export function SelF({
  b,
  k,
  label,
  opts,
  full,
  onPick,
}: {
  b: Bind;
  k: keyof QuickInput;
  label: string;
  opts: readonly (readonly [string, string])[];
  full?: boolean;
  onPick?: (v: string) => Partial<QuickInput>;
}) {
  const id = `${b.idp}_${k}`;
  return (
    <div className={full ? "full" : undefined}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        disabled={b.readOnly}
        value={String(b.v[k] ?? "")}
        onChange={(e) =>
          b.set({
            [k]: e.target.value,
            ...(onPick?.(e.target.value) ?? {}),
          } as Partial<QuickInput>)
        }
      >
        {opts.map(([a, l]) => (
          <option key={a} value={a}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ChkF({
  b,
  k,
  label,
  onPick,
}: {
  b: Bind;
  k: keyof QuickInput;
  label: string;
  onPick?: (v: boolean) => Partial<QuickInput>;
}) {
  return (
    <div style={{ alignSelf: "end" }}>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          color: "var(--ink)",
          fontSize: 14,
        }}
      >
        <input
          type="checkbox"
          disabled={b.readOnly}
          checked={Boolean(b.v[k])}
          onChange={(e) =>
            b.set({
              [k]: e.target.checked,
              ...(onPick?.(e.target.checked) ?? {}),
            } as Partial<QuickInput>)
          }
        />
        {label}
      </label>
    </div>
  );
}

export function TxtF({
  b,
  k,
  label,
  ph,
  full,
}: {
  b: Bind;
  k: keyof QuickInput;
  label: string;
  ph?: string;
  full?: boolean;
}) {
  const id = `${b.idp}_${k}`;
  return (
    <div className={full ? "full" : undefined}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        disabled={b.readOnly}
        value={String(b.v[k] ?? "")}
        placeholder={ph}
        onChange={(e) => b.set({ [k]: e.target.value } as Partial<QuickInput>)}
      />
    </div>
  );
}

export function Seg<T extends string>({
  value,
  opts,
  onPick,
  disabled,
  label,
}: {
  value: T;
  opts: readonly (readonly [T, string])[];
  onPick: (v: T) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {opts.map(([k, l]) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          aria-pressed={value === k}
          onClick={() => onPick(k)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
