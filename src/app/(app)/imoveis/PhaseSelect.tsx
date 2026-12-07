"use client";
import { useState, useTransition } from "react";
import { setPhaseAction } from "@/lib/actions/app";
import { PHASES, type Phase } from "@/lib/backend/types";

export function PhaseSelect({
  id,
  phase,
  name,
}: {
  id: string;
  phase: Phase;
  name: string;
}) {
  const [err, setErr] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div>
      <select
        aria-label={`Fase de ${name}`}
        defaultValue={phase}
        disabled={pending}
        onChange={(e) => {
          const el = e.currentTarget;
          const v = el.value;
          start(async () => {
            const r = await setPhaseAction(id, v);
            setErr(r.error);
            if (r.error) el.value = phase;
          });
        }}
      >
        {Object.entries(PHASES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      {err ? (
        <p className="alert" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
}
