import type { ReactNode } from "react";

/** Campo no padrão do v9: rótulo pequeno acima, input só com linha inferior. */
export function Field({
  id,
  label,
  hint,
  full,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={full ? "full" : undefined}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? (
        <p className="fine" style={{ marginTop: 4 }}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
