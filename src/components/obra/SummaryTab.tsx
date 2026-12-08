"use client";
import { useState, useTransition } from "react";
import { FINISH } from "@/engine/catalog";
import { brl, num, pct } from "@/engine/format";
import { prmN } from "@/engine/params";
import { saveScenarioAction } from "@/lib/actions/property";
import type { Scenario } from "@/lib/backend/types";
import type { TabProps } from "./shared";

/** Resumo da obra: as 4 colunas, por categoria e por cômodo, e a ponte com o cenário Base. */
export function SummaryTab({
  o,
  set,
  ro,
  ctx,
  pc,
  propId,
  base,
  dirty,
}: TabProps & { propId: string; base?: Scenario; dirty: boolean }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const max = Math.max(1, ...pc.byCat.map((c) => c.prev));
  const reformaCenario =
    base?.input.refMet === "manual" ? base.input.refManual : null;

  return (
    <div>
      <div className="kpis">
        <K l="ORÇADO" v={brl(pc.orc)} s={`${pc.items.length} itens`} />
        <K l="COMPROMETIDO" v={brl(pc.com)} s="notas e recibos lançados" />
        <K l="PAGO" v={brl(pc.paid)} s={`${pct(pc.fin)} do previsto`} />
        <K
          l="PREVISTO A CONCLUIR"
          v={brl(pc.prev)}
          cls={pc.prev > pc.orc + 1 ? "lo" : ""}
          s={
            pc.over.length
              ? `${pc.over.length} item(ns) acima do orçado`
              : "dentro do orçado"
          }
        />
        <K
          l="OBRA COM CONTINGÊNCIA"
          v={brl(pc.obra)}
          b
          s={`+ ${brl(pc.contRes)} de reserva`}
        />
        <K
          l="AVANÇO FÍSICO"
          v={`${num(pc.phys * 100, 0)}%`}
          s="pelo cronograma"
        />
      </div>

      <div className="form" style={{ marginTop: 24, alignItems: "end" }}>
        <div>
          <label htmlFor="ob-padrao">Padrão de acabamento desta obra</label>
          <select
            id="ob-padrao"
            value={o.padrao}
            disabled={ro}
            onChange={(e) => set((x) => ({ ...x, padrao: e.target.value }))}
          >
            <option value="">Padrão da conta</option>
            {Object.entries(FINISH).map(([k, [n, m]]) => (
              <option key={k} value={k}>
                {n} (× {num(m, 2)})
              </option>
            ))}
          </select>
        </div>
        <div className="fine">
          Contingência de {num(prmN(ctx, null, "cont"), 0)}% sobre o que ainda
          não foi contratado. Ajuste em Configurações.
        </div>
      </div>

      {base ? (
        <section className="sec t" style={{ marginTop: 32 }}>
          <header>
            <h2>Reforma no cenário “{base.name}”</h2>
            <span>
              {reformaCenario != null
                ? `hoje: ${brl(reformaCenario)} (valor fechado)`
                : "hoje: estimativa por CUB"}
            </span>
          </header>
          <p className="fine">
            Leva o previsto da obra com contingência ({brl(pc.obra)}) para a
            calculadora do imóvel, no lugar da estimativa.
          </p>
          {!ro ? (
            <div className="acts" style={{ gap: 10 }}>
              <button
                className="ghost"
                type="button"
                disabled={pending || dirty || pc.obra <= 0}
                title={dirty ? "Salve a obra antes" : undefined}
                onClick={() =>
                  start(async () => {
                    const r = await saveScenarioAction(propId, {
                      id: base.id,
                      name: base.name,
                      input: {
                        ...base.input,
                        refMet: "manual",
                        refManual: Math.round(pc.obra),
                      },
                    });
                    setMsg(
                      r.ok
                        ? "Cenário atualizado com o orçamento da obra."
                        : r.error,
                    );
                  })
                }
              >
                Usar o orçamento da obra no cenário
              </button>
              <span className="fine" role="status">
                {dirty ? "Salve a obra antes." : msg}
              </span>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="grid2">
        <section className="sec">
          <h2>Por categoria</h2>
          <div className="rows" style={{ marginTop: 14 }}>
            {pc.byCat.map((c) => (
              <div className="r" key={c.k}>
                <span className="n">{c.n}</span>
                <span className="val">{brl(c.prev)}</span>
                <span
                  style={{
                    gridColumn: "1 / -1",
                    height: 4,
                    background: "var(--line)",
                  }}
                  aria-hidden="true"
                >
                  <i
                    style={{
                      display: "block",
                      height: "100%",
                      width: `${(c.prev / max) * 100}%`,
                      background: "var(--sage)",
                    }}
                  />
                </span>
              </div>
            ))}
            {!pc.byCat.length ? (
              <p className="c">Sem itens ainda. Comece pelos cômodos.</p>
            ) : null}
          </div>
        </section>
        <section className="sec">
          <h2>Por cômodo</h2>
          <div className="rows" style={{ marginTop: 14 }}>
            {pc.byRoom
              .filter((r) => r.n_items)
              .map((r) => (
                <div className="r" key={r.id ?? "geral"}>
                  <span className="n">
                    {r.n} <em>{r.n_items} itens</em>
                  </span>
                  <span className="val">{brl(r.prev)}</span>
                </div>
              ))}
          </div>
          {pc.overdue.length ? (
            <p className="alert" style={{ marginTop: 20 }}>
              {pc.overdue.length} parcela(s) vencida(s),{" "}
              {brl(pc.overdue.reduce((a, i) => a + i.v, 0))}.
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function K({
  l,
  v,
  s,
  cls = "",
  b,
}: {
  l: string;
  v: string;
  s?: string;
  cls?: string;
  b?: boolean;
}) {
  return (
    <div className="kpi">
      <p>{l}</p>
      <div className={`v ${b ? "b" : ""} ${cls}`}>{v}</div>
      <small>{s ?? " "}</small>
    </div>
  );
}
