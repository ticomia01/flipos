"use client";
import { useState } from "react";
import { num, parseBRL } from "@/engine/format";

/** Campo numérico que aceita "1.234,56" e mostra formatado ao sair. Vazio = null. */
export function MoneyInput({
  id,
  value,
  onChange,
  decimals = 2,
  placeholder,
  disabled,
  ariaLabel,
  className,
}: {
  id?: string;
  ariaLabel?: string;
  className?: string;
  value: number | null;
  onChange: (v: number | null) => void;
  decimals?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  const show = (v: number | null) => (v == null ? "" : num(v, decimals));
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <input
      id={id}
      aria-label={ariaLabel}
      className={className}
      inputMode="decimal"
      value={editing ?? show(value)}
      placeholder={placeholder}
      disabled={disabled}
      onFocus={() => setEditing(show(value))}
      onChange={(e) => setEditing(e.target.value)}
      onBlur={() => {
        onChange(parseBRL(editing ?? ""));
        setEditing(null);
      }}
    />
  );
}
