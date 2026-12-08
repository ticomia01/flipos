"use client";
import { fmtDate } from "@/engine/format";
import type { DiaryEntry } from "@/modules/obra";
import { newId, patchById, todayLocal, type TabProps } from "./shared";

/** Diário de obra: o que foi feito no dia, equipe e clima. Mais recente primeiro. */
export function DiaryTab({ o, set, ro }: TabProps) {
  const entry = (id: string, patch: Partial<DiaryEntry>) =>
    set((x) => ({ ...x, diary: patchById(x.diary, id, patch) }));
  const sorted = [...o.diary].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      {!ro ? (
        <button
          className="btn"
          type="button"
          style={{ marginBottom: 20 }}
          onClick={() =>
            set((x) => ({
              ...x,
              diary: [
                {
                  id: newId(),
                  date: todayLocal(),
                  text: "",
                  team: "",
                  weather: "",
                },
                ...x.diary,
              ],
            }))
          }
        >
          Novo registro de hoje
        </button>
      ) : null}
      {!sorted.length ? <p className="c">Nenhum registro no diário.</p> : null}
      {sorted.map((d) => (
        <section className="sec" key={d.id} style={{ marginBottom: 24 }}>
          <header>
            <h2 style={{ fontSize: 16 }}>{fmtDate(d.date)}</h2>
            {!ro ? (
              <button
                className="mini d"
                type="button"
                onClick={() =>
                  set((x) => ({
                    ...x,
                    diary: x.diary.filter((y) => y.id !== d.id),
                  }))
                }
              >
                Excluir
              </button>
            ) : null}
          </header>
          <div className="form">
            <div>
              <label htmlFor={`di-date-${d.id}`}>Data</label>
              <input
                id={`di-date-${d.id}`}
                type="date"
                value={d.date}
                disabled={ro}
                onChange={(e) => entry(d.id, { date: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`di-team-${d.id}`}>Equipe no dia</label>
              <input
                id={`di-team-${d.id}`}
                value={d.team ?? ""}
                placeholder="Ex.: 2 pedreiros, 1 eletricista"
                disabled={ro}
                onChange={(e) => entry(d.id, { team: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor={`di-wx-${d.id}`}>Clima</label>
              <select
                id={`di-wx-${d.id}`}
                value={d.weather ?? ""}
                disabled={ro}
                onChange={(e) => entry(d.id, { weather: e.target.value })}
              >
                <option value="">—</option>
                <option>Sol</option>
                <option>Nublado</option>
                <option>Chuva</option>
              </select>
            </div>
            <div className="full">
              <label htmlFor={`di-text-${d.id}`}>
                O que foi feito, problemas e decisões
              </label>
              <textarea
                id={`di-text-${d.id}`}
                rows={3}
                value={d.text}
                disabled={ro}
                onChange={(e) => entry(d.id, { text: e.target.value })}
              />
            </div>
          </div>
        </section>
      ))}
      <p className="fine">
        Fotos do diário entram com o Firebase Storage (ainda não ligado).
      </p>
    </div>
  );
}
