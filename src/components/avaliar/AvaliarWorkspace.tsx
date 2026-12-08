"use client";
import { useMemo, useState } from "react";
import { isLeil } from "@/engine/catalog";
import { brl } from "@/engine/format";
import { makeCtx, prmN } from "@/engine/params";
import { quickCalc, quickMao } from "@/engine/quick";
import {
  ANSWER_STATUS,
  DISCIPLINES,
  QUESTIONS,
  diligenceScore,
  pautaText,
  riskMargin,
  suggestedCap,
  type AnswerStatus,
  type AvaliarData,
  type Discipline,
} from "@/modules/avaliar";
import type { Scenario } from "@/lib/backend/types";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { SaveBar } from "@/components/ui/SaveBar";
import { useModule } from "@/components/ui/useModule";

const pct0 = (n: number) => `${Math.round(n)}%`;

/** Aba Avaliar: diligência por disciplina, índice de risco, pauta da equipe e teto de lance. */
export function AvaliarWorkspace({
  prop,
  scenarios,
  initial,
  orgParams,
  canEdit,
}: {
  prop: { id: string; name: string; modality: string };
  scenarios: Scenario[];
  initial: AvaliarData;
  orgParams: Record<string, number | string>;
  canEdit: boolean;
}) {
  const m = useModule(prop.id, "avaliar", initial);
  const d = m.draft;
  const ctx = useMemo(() => makeCtx({ orgParams }), [orgParams]);
  const [scenId, setScenId] = useState(scenarios[0]?.id);
  const [disc, setDisc] = useState<Discipline | "todas">("todas");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [copied, setCopied] = useState("");

  const s = useMemo(() => diligenceScore(d.answers), [d.answers]);
  const scen = scenarios.find((x) => x.id === scenId) ?? scenarios[0];
  const r = scen ? quickCalc(ctx, scen.input) : null;
  const maxPrice = scen ? quickMao(ctx, scen.input) : null;
  const cap = suggestedCap(maxPrice, s);
  const meta = prmN(ctx, null, "meta");
  const leilao = isLeil(prop.modality);

  const setAnswer = (id: string, patch: { st?: AnswerStatus; obs?: string }) =>
    m.update((x) => {
      const cur = x.answers[id] ?? {};
      const next = { ...cur, ...patch };
      if (patch.st && cur.st === patch.st) delete next.st; // clicar de novo limpa
      return { ...x, answers: { ...x.answers, [id]: next } };
    });

  const shown = QUESTIONS.filter(
    (q) =>
      (disc === "todas" || q.d === disc) && (!onlyOpen || !d.answers[q.id]?.st),
  );

  const copyPauta = async () => {
    try {
      await navigator.clipboard.writeText(pautaText(prop.name, s));
      setCopied("Pauta copiada.");
    } catch {
      setCopied("Não deu para copiar; selecione o texto da pauta.");
    }
  };

  return (
    <div>
      <div className="kpis">
        <Kpi
          l="ÍNDICE DE RISCO"
          v={pct0(s.indice)}
          cls={
            s.tone === "neg"
              ? "lo"
              : s.tone === "pos" && s.respondidas
                ? "hi"
                : ""
          }
          s={`${s.riscos.length} ponto(s) marcado(s) como risco`}
        />
        <Kpi
          l="RESPONDIDO"
          v={pct0(s.cobertura)}
          s={`${s.respondidas} de ${s.total} perguntas`}
        />
        <Kpi
          l="BLOQUEADORES EM ABERTO"
          v={String(s.bloqueadores.length)}
          cls={s.bloqueadores.length ? "lo" : "hi"}
          s="não se dá lance com isso aberto"
        />
        <Kpi
          l="OPORTUNIDADES"
          v={String(s.oports.length)}
          s="pontos de barganha"
        />
      </div>

      <section className="sec t" style={{ marginTop: 32 }}>
        <header>
          <h2>{leilao ? "Teto de lance" : "Preço máximo de compra"}</h2>
          <span>calculado pelo motor, a partir de um cenário</span>
        </header>
        <div className="form" style={{ alignItems: "end" }}>
          <div>
            <label htmlFor="av-scen">Cenário</label>
            <select
              id="av-scen"
              value={scen?.id}
              onChange={(e) => setScenId(e.target.value)}
            >
              {scenarios.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="av-teto">Teto decidido pela equipe (R$)</label>
            <MoneyInput
              id="av-teto"
              decimals={0}
              disabled={!canEdit}
              value={d.tetoDecidido}
              placeholder={cap ? `sugerido: ${brl(cap)}` : "—"}
              onChange={(n) => m.update((x) => ({ ...x, tetoDecidido: n }))}
            />
          </div>
        </div>
        <div className="kpis" style={{ marginTop: 18, borderTopWidth: 1 }}>
          <Kpi l="PREÇO NO CENÁRIO" v={r ? brl(r.preco) : "—"} s={scen?.name} />
          <Kpi
            l={`MÁXIMO PARA ${meta}% DE MARGEM`}
            v={maxPrice != null ? brl(maxPrice) : "—"}
            s={
              scen?.input.obj === "flip"
                ? "meta de margem da conta"
                : "só para comprar e vender"
            }
          />
          <Kpi
            l="TETO SUGERIDO"
            v={cap != null ? brl(cap) : "—"}
            b
            s={`máximo menos ${pct0(riskMargin(s) * 100)} de folga de risco`}
          />
          <Kpi
            l="TETO DECIDIDO"
            v={d.tetoDecidido != null ? brl(d.tetoDecidido) : "—"}
            cls={
              d.tetoDecidido != null && cap != null && d.tetoDecidido > cap
                ? "lo"
                : ""
            }
            s={
              d.tetoDecidido != null && cap != null && d.tetoDecidido > cap
                ? "acima do sugerido"
                : "por escrito, antes do leilão"
            }
          />
        </div>
        {s.bloqueadores.length ? (
          <p className="alert" role="alert">
            Não dê lance ainda: {s.bloqueadores.length} pergunta(s)
            bloqueadora(s) sem resposta.
          </p>
        ) : null}
      </section>

      {s.riscos.length || s.oports.length ? (
        <div className="grid2">
          <section className="sec c">
            <h2>Riscos a tratar antes</h2>
            <ul className="fine" style={{ marginTop: 10, paddingLeft: 18 }}>
              {s.riscos.map(({ q, a }) => (
                <li key={q.id}>
                  <b>{DISCIPLINES[q.d].label}:</b> {q.q}
                  {a.obs ? ` (${a.obs})` : ""}
                </li>
              ))}
              {!s.riscos.length ? <li>Nenhum risco marcado.</li> : null}
            </ul>
          </section>
          <section className="sec t">
            <h2>Pontos de barganha</h2>
            <ul className="fine" style={{ marginTop: 10, paddingLeft: 18 }}>
              {s.oports.map(({ q, a }) => (
                <li key={q.id}>
                  <b>{DISCIPLINES[q.d].label}:</b> {q.q}
                  {a.obs ? ` (${a.obs})` : ""}
                </li>
              ))}
              {!s.oports.length ? <li>Nenhuma oportunidade marcada.</li> : null}
            </ul>
          </section>
        </div>
      ) : null}

      <section className="sec" style={{ marginTop: 40 }}>
        <header>
          <h2>Diligência</h2>
          <span>
            clique no status; clicar de novo volta a “em aberto” ·{" "}
            <button className="mini" type="button" onClick={copyPauta}>
              Copiar pauta da equipe
            </button>{" "}
            {copied}
          </span>
        </header>
        <div
          className="acts"
          style={{ flexWrap: "wrap", gap: 10, marginBottom: 8 }}
        >
          <div className="seg" role="group" aria-label="Disciplina">
            {(
              ["todas", ...Object.keys(DISCIPLINES)] as (Discipline | "todas")[]
            ).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={disc === k}
                onClick={() => setDisc(k)}
              >
                {k === "todas" ? "Todas" : DISCIPLINES[k].label}{" "}
                {k === "todas"
                  ? QUESTIONS.length
                  : QUESTIONS.filter((q) => q.d === k).length}
              </button>
            ))}
          </div>
          <label
            style={{
              display: "inline-flex",
              gap: 6,
              alignItems: "center",
              fontSize: 13,
            }}
          >
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
            />
            Só em aberto
          </label>
        </div>
        <div className="qlist">
          {shown.map((q) => {
            const a = d.answers[q.id] ?? {};
            return (
              <div className="q" key={q.id}>
                <div>
                  <div className="k">
                    {DISCIPLINES[q.d].label.toUpperCase()} ·{" "}
                    {DISCIPLINES[q.d].who} · peso {q.p}
                    {q.b ? <b> · bloqueador</b> : null}
                  </div>
                  <div className="t">{q.q}</div>
                  <div className="w">{q.w}</div>
                </div>
                <div
                  className="seg"
                  role="group"
                  aria-label={`Status: ${q.q}`}
                  style={{ alignSelf: "start" }}
                >
                  {(Object.keys(ANSWER_STATUS) as AnswerStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={!canEdit}
                      aria-pressed={a.st === st}
                      onClick={() => setAnswer(q.id, { st })}
                    >
                      {ANSWER_STATUS[st]}
                    </button>
                  ))}
                </div>
                <input
                  aria-label={`Observação: ${q.q}`}
                  placeholder="Quem respondeu, o que achou, número…"
                  value={a.obs ?? ""}
                  disabled={!canEdit}
                  maxLength={500}
                  onChange={(e) => setAnswer(q.id, { obs: e.target.value })}
                />
              </div>
            );
          })}
          {!shown.length ? (
            <p className="c">Nada em aberto nesta disciplina.</p>
          ) : null}
        </div>
      </section>

      <section className="sec" style={{ marginTop: 40 }}>
        <h2>Parecer</h2>
        <div className="form" style={{ marginTop: 14 }}>
          <div className="full">
            <label htmlFor="av-parecer">
              Conclusão da equipe (e, no futuro, da junta de IA)
            </label>
            <textarea
              id="av-parecer"
              rows={5}
              disabled={!canEdit}
              value={d.parecer}
              onChange={(e) =>
                m.update((x) => ({ ...x, parecer: e.target.value }))
              }
            />
          </div>
        </div>
      </section>

      {canEdit ? (
        <SaveBar
          dirty={m.dirty}
          pending={m.pending}
          onSave={m.save}
          onUndo={m.undo}
          msg={m.msg}
          label="Salvar avaliação"
        />
      ) : (
        <p className="fine">
          Você pode ver a avaliação, mas não editar nesta conta.
        </p>
      )}
    </div>
  );
}

function Kpi({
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
