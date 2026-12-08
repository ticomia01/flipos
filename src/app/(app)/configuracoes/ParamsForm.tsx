"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { num, parseBRL } from "@/engine/format";
import { P0, PL, type ParamKey } from "@/engine/params";
import { GOAL_LABELS, GOALS_DEFAULT, type Goals } from "@/engine/verdict";
import { FINISH } from "@/engine/catalog";
import { updateOrgParamsAction } from "@/lib/actions/property";

type Def = {
  key: string;
  label: string;
  unit: string;
  def: number | string;
  text?: boolean;
};

const GROUPS: [string, Def[]][] = (() => {
  const goals: Def[] = (Object.keys(GOALS_DEFAULT) as (keyof Goals)[]).map(
    (k) => ({
      key: "goal_" + k,
      label: GOAL_LABELS[k],
      unit: "",
      def: GOALS_DEFAULT[k],
    }),
  );
  const by = new Map<string, Def[]>();
  for (const k of Object.keys(P0) as ParamKey[]) {
    const [label, unit, group] = PL[k];
    const def = P0[k];
    if (!by.has(group)) by.set(group, []);
    by.get(group)!.push({
      key: k,
      label,
      unit,
      def,
      text: typeof def === "string",
    });
  }
  return [["Metas do negócio (0 desliga a meta)", goals], ...by.entries()];
})();

const show = (v: unknown) =>
  v === undefined || v === null || v === ""
    ? ""
    : typeof v === "number"
      ? num(v, Number.isInteger(v) ? 0 : 2)
      : String(v);

/** Metas e parâmetros da conta. Só dono e administrador salvam. */
export function ParamsForm({
  params,
  canEdit,
}: {
  params: Record<string, number | string>;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const patch: Record<string, number | string | null> = {};
        for (const [, defs] of GROUPS)
          for (const d of defs) {
            const raw = String(f.get(d.key) ?? "").trim();
            if (!raw) patch[d.key] = null;
            else if (d.text) patch[d.key] = raw;
            else {
              const n = parseBRL(raw);
              if (n == null)
                return setMsg({ error: `Valor inválido em "${d.label}".` });
              patch[d.key] = n;
            }
          }
        start(async () => {
          const r = await updateOrgParamsAction(patch);
          setMsg(r.ok ? { info: "Configurações salvas." } : { error: r.error });
          if (r.ok) router.refresh();
        });
      }}
    >
      {GROUPS.map(([g, defs]) => (
        <section className="sec" key={g} style={{ marginBottom: 34 }}>
          <h2>{g}</h2>
          <div className="form" style={{ marginTop: 14 }}>
            {defs.map((d) => (
              <div key={d.key}>
                <label htmlFor={"cfg_" + d.key}>
                  {d.label}
                  {d.unit ? ` (${d.unit})` : ""}
                </label>
                {d.key === "padrao" ? (
                  <select
                    id={"cfg_" + d.key}
                    name={d.key}
                    defaultValue={String(params[d.key] ?? "")}
                    disabled={!canEdit}
                  >
                    <option value="">
                      Padrão (
                      {String(
                        FINISH[d.def as keyof typeof FINISH]?.[0] ?? d.def,
                      )}
                      )
                    </option>
                    {Object.entries(FINISH).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v[0]}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={"cfg_" + d.key}
                    name={d.key}
                    inputMode={d.text ? undefined : "decimal"}
                    defaultValue={show(params[d.key])}
                    placeholder={show(d.def)}
                    disabled={!canEdit}
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      {canEdit ? (
        <div className="acts" style={{ gap: 12 }}>
          <button className="btn" type="submit" disabled={pending}>
            Salvar configurações
          </button>
          {msg.error ? (
            <p className="alert" role="alert">
              {msg.error}
            </p>
          ) : msg.info ? (
            <p className="fine" role="status" style={{ margin: 0 }}>
              {msg.info}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="fine">
          Só o dono e administradores mudam as configurações.
        </p>
      )}
    </form>
  );
}
