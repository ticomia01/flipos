"use client";
import { CATS } from "@/engine/catalog";
import { addDays, daysBetween, fmtDate, num } from "@/engine/format";
import type { Task } from "@/engine/types";
import { NumIn, newId, patchById, todayLocal, type TabProps } from "./shared";

/** Cronograma: etapas com início, duração em dias e % feito, com barras proporcionais. */
export function ScheduleTab({ o, set, ro, pc }: TabProps) {
  const task = (id: string, patch: Partial<Task>) =>
    set((x) => ({ ...x, tasks: patchById(x.tasks, id, patch) }));
  const start0 = o.start || todayLocal();
  const fromBudget = () =>
    set((x) => {
      let cursor = start0;
      const tasks: Task[] = pc.byCat.map((c) => {
        const dur = Math.max(2, Math.round(c.orc / 4000));
        const t: Task = {
          id: newId(),
          name: c.n,
          cat: c.k,
          start: cursor,
          dur,
          pct: 0,
        };
        cursor = addDays(cursor, Math.ceil(dur * 0.6));
        return t;
      });
      return { ...x, start: start0, tasks };
    });

  const starts = o.tasks.map((t) => t.start || start0);
  const ends = o.tasks.map((t, i) => addDays(starts[i], Number(t.dur) || 0));
  const min = starts.length ? starts.reduce((a, b) => (a < b ? a : b)) : start0;
  const max = ends.length ? ends.reduce((a, b) => (a > b ? a : b)) : start0;
  const span = Math.max(1, daysBetween(min, max));

  return (
    <div>
      <div className="form" style={{ alignItems: "end", marginBottom: 20 }}>
        <div>
          <label htmlFor="ob-start">Início da obra</label>
          <input
            id="ob-start"
            type="date"
            value={o.start}
            disabled={ro}
            onChange={(e) => set((x) => ({ ...x, start: e.target.value }))}
          />
        </div>
        <div className="acts" style={{ gap: 10, flexWrap: "wrap" }}>
          {!ro ? (
            <>
              <button
                className="btn"
                type="button"
                onClick={() =>
                  set((x) => ({
                    ...x,
                    tasks: [
                      ...x.tasks,
                      {
                        id: newId(),
                        name: "Nova etapa",
                        start: ends.length ? max : start0,
                        dur: 5,
                        pct: 0,
                      },
                    ],
                  }))
                }
              >
                Adicionar etapa
              </button>
              {!o.tasks.length && pc.byCat.length ? (
                <button className="ghost" type="button" onClick={fromBudget}>
                  Criar etapas a partir do orçamento
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
      <p className="fine">
        Avanço físico ponderado pela duração: <b>{num(pc.phys * 100, 0)}%</b> ·
        término previsto {fmtDate(max)} ({span} dias)
      </p>
      {o.tasks.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Etapa</th>
                <th>Início</th>
                <th className="num">Dias</th>
                <th className="num">% feito</th>
                <th style={{ minWidth: 220 }}>Linha do tempo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {o.tasks.map((t, i) => {
                const left = (daysBetween(min, starts[i]) / span) * 100;
                const width = Math.max(
                  1.5,
                  ((Number(t.dur) || 0) / span) * 100,
                );
                return (
                  <tr key={t.id}>
                    <td className="w">
                      <input
                        aria-label="Nome da etapa"
                        value={t.name}
                        disabled={ro}
                        onChange={(e) => task(t.id, { name: e.target.value })}
                      />
                      {t.cat ? (
                        <span className="fine">
                          {CATS.find(([k]) => k === t.cat)?.[1]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <input
                        type="date"
                        aria-label="Início da etapa"
                        value={t.start ?? ""}
                        disabled={ro}
                        onChange={(e) => task(t.id, { start: e.target.value })}
                      />
                    </td>
                    <td className="num">
                      <NumIn
                        v={t.dur}
                        step="1"
                        w={60}
                        ro={ro}
                        label="Duração em dias"
                        on={(dur) => task(t.id, { dur })}
                      />
                    </td>
                    <td className="num">
                      <NumIn
                        v={t.pct}
                        step="5"
                        w={60}
                        ro={ro}
                        label="Percentual feito"
                        on={(pct) => task(t.id, { pct: Math.min(100, pct) })}
                      />
                    </td>
                    <td>
                      <div
                        style={{
                          position: "relative",
                          height: 10,
                          borderBottom: "0.5px solid var(--line)",
                        }}
                        aria-hidden="true"
                      >
                        <div
                          style={{
                            position: "absolute",
                            left: `${left}%`,
                            width: `${width}%`,
                            height: "100%",
                            background: "var(--sage)",
                            opacity: 0.45,
                          }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            left: `${left}%`,
                            width: `${(width * (Number(t.pct) || 0)) / 100}%`,
                            height: "100%",
                            background: "var(--teal)",
                          }}
                        />
                      </div>
                    </td>
                    <td>
                      {!ro ? (
                        <button
                          className="mini"
                          type="button"
                          onClick={() =>
                            set((x) => ({
                              ...x,
                              tasks: x.tasks.filter((y) => y.id !== t.id),
                            }))
                          }
                        >
                          Remover
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="c">
          Nenhuma etapa. Crie a partir do orçamento ou adicione uma a uma.
        </p>
      )}
    </div>
  );
}
