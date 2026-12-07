"use client";
import { useMemo, useState, useTransition } from "react";
import { makeCtx } from "@/engine/params";
import type { QuickInput } from "@/engine/quick";
import { goalsFrom } from "@/engine/verdict";
import type { Scenario } from "@/lib/backend/types";
import {
  deleteScenarioAction,
  saveScenarioAction,
} from "@/lib/actions/property";
import { Compare } from "./Compare";
import { MonthsChart } from "./MonthsChart";
import { QuickForm } from "./QuickForm";
import { Results, VerdictBadge } from "./Results";

type Draft = { name: string; input: QuickInput };

/** Cenários de um imóvel: editar, salvar, duplicar, excluir, comparar até 4 e ver resultado × prazo. */
export function ScenarioWorkspace({
  propId,
  initial,
  orgParams,
  canEdit,
}: {
  propId: string;
  initial: Scenario[];
  orgParams: Record<string, number | string>;
  canEdit: boolean;
}) {
  const ctx = useMemo(() => makeCtx({ orgParams }), [orgParams]);
  const goals = useMemo(() => goalsFrom(orgParams), [orgParams]);
  const [saved, setSaved] = useState<Scenario[]>(initial);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [active, setActive] = useState<string | undefined>(initial[0]?.id);
  const [cmp, setCmp] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ error?: string; info?: string }>({});
  const [pending, start] = useTransition();

  const cur = (id: string): Draft => {
    const s = saved.find((x) => x.id === id)!;
    return drafts[id] ?? { name: s.name, input: s.input };
  };
  const a =
    active && saved.some((s) => s.id === active) ? active : saved[0]?.id;
  if (!a) return null;
  const d = cur(a);
  const dirty = Boolean(drafts[a]);
  const edit = (p: Partial<Draft>) =>
    setDrafts((x) => ({ ...x, [a]: { ...d, ...p } }));

  const save = (
    id: string | undefined,
    draft: Draft,
    then?: (s: Scenario) => void,
  ) =>
    start(async () => {
      const r = await saveScenarioAction(propId, { id, ...draft });
      if (!r.ok) return setMsg({ error: r.error });
      setSaved((xs) =>
        xs.some((x) => x.id === r.data.id)
          ? xs.map((x) => (x.id === r.data.id ? r.data : x))
          : [...xs, r.data],
      );
      setDrafts((x) => {
        const n = { ...x };
        delete n[r.data.id];
        return n;
      });
      setMsg({ info: `Cenário "${r.data.name}" salvo.` });
      then?.(r.data);
    });

  const remove = () =>
    start(async () => {
      const r = await deleteScenarioAction(propId, a);
      if (!r.ok) return setMsg({ error: r.error });
      setSaved((xs) => xs.filter((x) => x.id !== a));
      setCmp((xs) => xs.filter((x) => x !== a));
      setActive(undefined);
      setMsg({ info: `Cenário "${d.name}" excluído.` });
    });

  const cmpItems = cmp
    .filter((id) => saved.some((s) => s.id === id))
    .map((id) => ({ id, ...cur(id) }));
  const chartSeries = cmpItems.length >= 2 ? cmpItems : [{ id: a, ...d }];

  return (
    <div>
      <div
        className="acts"
        style={{ flexWrap: "wrap", gap: 10, marginBottom: 18 }}
        role="tablist"
        aria-label="Cenários"
      >
        {saved.map((s) => {
          const sd = cur(s.id);
          return (
            <span
              key={s.id}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <input
                type="checkbox"
                aria-label={`Comparar ${sd.name}`}
                checked={cmp.includes(s.id)}
                onChange={(e) =>
                  setCmp((xs) =>
                    e.target.checked
                      ? [...xs, s.id].slice(-4)
                      : xs.filter((x) => x !== s.id),
                  )
                }
              />
              <button
                type="button"
                role="tab"
                aria-selected={s.id === a}
                className={s.id === a ? "btn" : "ghost"}
                onClick={() => setActive(s.id)}
              >
                {sd.name}
                {drafts[s.id] ? " •" : ""}
              </button>
              <VerdictBadge input={sd.input} ctx={ctx} goals={goals} />
            </span>
          );
        })}
      </div>
      {canEdit ? (
        <div className="form" style={{ marginBottom: 20, alignItems: "end" }}>
          <div>
            <label htmlFor="scen_name">Nome do cenário</label>
            <input
              id="scen_name"
              value={d.name}
              maxLength={60}
              onChange={(e) => edit({ name: e.target.value })}
            />
          </div>
          <div className="acts" style={{ gap: 10, flexWrap: "wrap" }}>
            <button
              className="btn"
              type="button"
              disabled={pending || !dirty}
              onClick={() => save(a, d)}
            >
              Salvar cenário
            </button>
            <button
              className="ghost"
              type="button"
              disabled={pending}
              onClick={() =>
                save(
                  undefined,
                  { name: (d.name + " (cópia)").slice(0, 60), input: d.input },
                  (s) => setActive(s.id),
                )
              }
            >
              Duplicar
            </button>
            {dirty ? (
              <button
                className="ghost"
                type="button"
                onClick={() =>
                  setDrafts((x) => {
                    const n = { ...x };
                    delete n[a];
                    return n;
                  })
                }
              >
                Desfazer
              </button>
            ) : null}
            <button
              className="mini d"
              type="button"
              disabled={pending || saved.length <= 1}
              onClick={remove}
            >
              Excluir cenário
            </button>
          </div>
        </div>
      ) : (
        <p className="fine">
          Você pode ver os cenários, mas não editar nesta conta.
        </p>
      )}
      {msg.error ? (
        <p className="alert" role="alert">
          {msg.error}
        </p>
      ) : msg.info ? (
        <p className="fine" role="status">
          {msg.info}
        </p>
      ) : null}
      <div className="grid2" style={{ marginTop: 10, alignItems: "start" }}>
        <QuickForm
          key={a}
          value={d.input}
          onChange={(input) => edit({ input })}
          readOnly={!canEdit}
          idp={"s_" + a.slice(0, 6)}
        />
        <div style={{ position: "sticky", top: 16 }}>
          <Results input={d.input} ctx={ctx} goals={goals} />
        </div>
      </div>
      <section className="sec" style={{ marginTop: 48 }}>
        <header>
          <h2>Resultado × prazo</h2>
          <span>
            {cmpItems.length >= 2 ? "cenários marcados" : "cenário aberto"};
            marque até 4 cenários para comparar
          </span>
        </header>
        <MonthsChart
          ctx={ctx}
          series={chartSeries}
          prazoMax={goals.prazoMax || undefined}
        />
        <Compare ctx={ctx} goals={goals} items={cmpItems} />
      </section>
    </div>
  );
}
