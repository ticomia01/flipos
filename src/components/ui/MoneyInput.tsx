"use client";
import { useEffect, useState } from "react";
import { num, parseBRL } from "@/engine/format";

/** Campo numérico que aceita "1.234,56" e mostra formatado ao sair. Vazio = null. */
export function MoneyInput({
  id,
  value,
  onChange,
  decimals = 2,
  placeholder,
  disabled,
}: {
  id: string;
  value: number | null;
  onChange: (v: number | null) => void;
  decimals?: number;
  placeholder?: string;
  disabled?: boolean;
}) {
  const show = (v: number | null) => (v == null ? "" : num(v, decimals));
  const [text, setText] = useState(show(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(show(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, focused]);
  return (
    <input
      id={id}
      inputMode="decimal"
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        setFocused(false);
        const v = parseBRL(text);
        onChange(v);
        setText(show(v));
      }}
    />
  );
}
