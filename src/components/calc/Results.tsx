"use client";
import type { ReactNode } from "react";
import { isLeil } from "@/engine/catalog";
import { brl, pct } from "@/engine/format";
import { prmN } from "@/engine/params";
import {
  quickBreakEven,
  quickCalc,
  quickMao,
  quickNotes,
  type QuickInput,
} from "@/engine/quick";
import type { Ctx } from "@/engine/types";
import { verdict, type Goals } from "@/engine/verdict";

const R = (v: number | undefined | null) =>
  v == null || !Number.isFinite(v) ? "—" : brl(v);

function Kpi({
  l,
  v,
  s,
  cls = "",
  b,
}: {
  l: string;
  v: string;
  s?: ReactNode;
  cls?: string;
  b?: boolean;
}) {
  return (
    <div className="kpi">
      <p>{l}</p>
      <div className={`v ${b ? "b" : ""} ${cls}`}>{v}</div>
      <small className={cls}>{s ?? " "}</small>
    </div>
  );
}
const L = ({
  a,
  b,
  cls = "",
}: {
  a: ReactNode;
  b: ReactNode;
  cls?: string;
}) => (
  <div className={`ln ${cls}`}>
    <span>{a}</span>
    <span>{b}</span>
  </div>
);

export function VerdictBadge({
  input,
  ctx,
  goals,
}: {
  input: QuickInput;
  ctx: Ctx;
  goals: Goals;
}) {
  const v = verdict(quickCalc(ctx, input), goals);
  if (v.tone === "neutral") return null;
  const cls =
    v.tone === "pos" ? "pill t" : v.tone === "neg" ? "pill c" : "pill w";
  return <span className={cls}>{v.label}</span>;
}

/** Painel de resultado: KPIs, composição, linhas, sensibilidade, lance máximo, veredito e avisos. */
export function Results({
  input: c,
  ctx,
  goals,
}: {
  input: QuickInput;
  ctx: Ctx;
  goals: Goals;
}) {
  const r = quickCalc(ctx, c);
  const v = verdict(r, goals);
  const parts = (
    [
      ["Compra e custos", r.acq],
      ["Reforma", r.reforma],
      ["Carregamento e juros", r.hold + r.jur],
      ["Outros", r.outros + r.aluguel],
    ] as [string, number][]
  ).filter((x) => x[1] > 0);
  const tot = parts.reduce((s, x) => s + x[1], 0) || 1;
  const bar = (
    <>
      <div style={{ display: "flex", height: 6, margin: "16px 0 8px", gap: 2 }}>
        {parts.map(([l, val], i) => (
          <i
            key={l}
            style={{
              flex: val / tot,
              background:
                i === 1
                  ? "var(--teal)"
                  : i === 0
                    ? "var(--ink)"
                    : "var(--line2)",
            }}
          />
        ))}
      </div>
      <div className="legend" style={{ marginTop: 6 }}>
        {parts.map(([l, val]) => (
          <span key={l}>
            {l} {pct(val / tot)}
          </span>
        ))}
      </div>
    </>
  );
  const leil = isLeil(c.mod);
  let body: ReactNode;
  if (r.flip) {
    const mao = quickMao(ctx, c);
    const be = quickBreakEven(ctx, c);
    const meta = prmN(ctx, null, "meta") / 100;
    const sens = (
      [
        ["Menor", c.vMenor],
        [
          "Médio",
          c.vMenor && c.vMaior
            ? (Number(c.vMenor) + Number(c.vMaior)) / 2
            : null,
        ],
        ["Maior", c.vMaior],
        ["Seu preço", c.venda],
      ] as [string, number | null][]
    ).filter((x) => Number(x[1]));
    body = (
      <>
        <div className="kpis" style={{ borderTop: 0 }}>
          <Kpi
            l="Lucro líquido"
            v={R(r.net)}
            s={
              c.comp === "PF"
                ? "após IR de pessoa física"
                : "após impostos da PJ"
            }
            cls={(r.net ?? 0) < 0 ? "lo" : ""}
            b
          />
          <Kpi
            l="Margem"
            v={pct(r.margin)}
            s={"meta " + pct(meta)}
            cls={(r.margin ?? 0) < meta ? "lo" : "hi"}
          />
          <Kpi l="ROI" v={pct(r.roi)} s={pct(r.roiA) + " ao ano"} />
          <Kpi
            l="Contra aplicar"
            v={R(r.res)}
            s={"lucro − rendimento " + R(r.opp)}
            cls={(r.res ?? 0) < 0 ? "lo" : ""}
          />
        </div>
        {bar}
        <div style={{ marginTop: 14 }}>
          <L a={leil ? "Lance" : "Compra"} b={R(r.preco)} />
          {r.leil ? <L a="Comissão do leiloeiro" b={R(r.leil)} /> : null}
          <L a="ITBI" b={R(r.itbi)} />
          <L
            a={
              c.mod === "leilao_judicial"
                ? "Carta de arrematação e registro"
                : "Escritura e registro"
            }
            b={R(r.cart)}
          />
          <L a="Assessoria e certidões" b={R(r.adv)} />
          {r.deb ? <L a="Débitos assumidos" b={R(r.deb)} /> : null}
          {r.corrC ? <L a="Corretagem na compra" b={R(r.corrC)} /> : null}
          {r.desoc ? <L a="Desocupação" b={R(r.desoc)} /> : null}
          <L
            a="Reforma"
            b={
              <>
                {R(r.reforma)}
                {c.refMet === "cub" ? (
                  <span className="c"> ({R(r.cubM2)}/m²)</span>
                ) : null}
              </>
            }
          />
          <L a={`Carregamento (${R(r.holdM)}/mês × ${r.M})`} b={R(r.hold)} />
          {r.jur ? <L a="Juros do financiamento" b={R(r.jur)} /> : null}
          <L a="Serviços e outras" b={R(r.outros)} />
          <L a="Investimento total" b={R(r.total)} cls="t" />
          <L a="Venda" b={R(r.venda)} />
          <L a="Corretagem" b={`− ${R(r.corr)}`} />
          <L a="Lucro antes de impostos" b={R(r.bruto)} />
          <L
            a={
              c.comp === "PF"
                ? r.isento
                  ? "IR isento: " + r.isento
                  : `IR sobre ganho de ${R(r.ganho)}`
                : "PIS, COFINS, IRPJ e CSLL (presumido)"
            }
            b={`− ${R(r.tax)}`}
          />
          <L a="Lucro líquido" b={R(r.net)} cls="t" />
        </div>
        <h3 style={{ marginTop: 22 }}>Se vender pelo valor comercial</h3>
        {sens.map(([l, val]) => {
          const x = quickCalc(ctx, c, { venda: Number(val) });
          return (
            <L
              key={l}
              a={`${l} · ${R(Number(val))}`}
              b={`${R(x.net)} · ${pct(x.margin)}`}
            />
          );
        })}
        {(
          [
            ["Reforma 20% mais cara", { refF: 1.2 }],
            ["Venda 10% menor", { venda: (r.venda ?? 0) * 0.9 }],
          ] as const
        ).map(([l, o]) => {
          const x = quickCalc(ctx, c, o);
          return <L key={l} a={l} b={`${R(x.net)} · ${pct(x.margin)}`} />;
        })}
        <div className="kpis" style={{ marginTop: 18 }}>
          <Kpi
            l={leil ? "Lance máximo" : "Oferta máxima"}
            v={mao == null ? "—" : R(mao)}
            s="para a meta de margem"
            cls={mao != null && r.preco > mao ? "lo" : ""}
          />
          <Kpi
            l="Venda de equilíbrio"
            v={be == null ? "—" : R(be)}
            s="lucro zero"
          />
        </div>
      </>
    );
  } else if (c.obj === "comprar_morar") {
    body = (
      <>
        <div className="kpis" style={{ borderTop: 0 }}>
          <Kpi
            l="Custo total para morar"
            v={R(r.total)}
            s={R(r.m2) + "/m²"}
            b
          />
          <Kpi l="Valor de mercado" v={R(r.venda)} s={R(r.m2Mkt) + "/m²"} />
          <Kpi
            l="Ganho patrimonial"
            v={R(r.ganho)}
            s={pct(r.desc) + " abaixo do mercado"}
            cls={(r.ganho ?? 0) < 0 ? "lo" : "hi"}
          />
          {r.fin ? (
            <Kpi l="1ª parcela" v={R(r.sac)} s={"SAC · Price " + R(r.price)} />
          ) : null}
        </div>
        {bar}
        <div style={{ marginTop: 14 }}>
          <L a="Compra" b={R(r.preco)} />
          <L a="Custos da compra" b={R(r.acq - r.preco)} />
          <L a="Reforma" b={R(r.reforma)} />
          <L
            a={`Condomínio, IPTU e contas até mudar (${r.M} meses)`}
            b={R(r.hold)}
          />
          {r.aluguel ? <L a="Aluguel pago até mudar" b={R(r.aluguel)} /> : null}
          {r.jur ? <L a="Juros até mudar" b={R(r.jur)} /> : null}
          <L a="Serviços e outras" b={R(r.outros)} />
          <L a="Custo total" b={R(r.total)} cls="t" />
          {r.fin ? (
            <>
              <L a="Valor financiado" b={R(r.fin)} />
              <L a="Entrada e custos à vista" b={R(r.total - r.fin)} />
            </>
          ) : null}
        </div>
      </>
    );
  } else {
    body = (
      <>
        <div className="kpis" style={{ borderTop: 0 }}>
          <Kpi l="Custo da reforma" v={R(r.total)} s={R(r.m2) + "/m²"} b />
          <Kpi
            l="Valorização"
            v={R(r.valoriz)}
            s={r.vA ? `${R(r.vA)} → ${R(r.venda)}` : "informe o valor atual"}
            cls={(r.valoriz ?? 0) < r.total ? "lo" : "hi"}
          />
          <Kpi
            l="Retorno da reforma"
            v={pct(r.roiRef)}
            s="valorização ÷ custo"
          />
        </div>
        {bar}
        <div style={{ marginTop: 14 }}>
          <L a="Reforma" b={R(r.reforma)} />
          <L a="Serviços e outras" b={R(r.outros)} />
          {r.aluguel ? <L a="Aluguel durante a obra" b={R(r.aluguel)} /> : null}
          <L a="Custo total" b={R(r.total)} cls="t" />
        </div>
      </>
    );
  }
  return (
    <div data-testid="calc-results">
      <section
        className={`sec ${r.flip ? ((r.net ?? 0) >= 0 ? "t" : "c") : ""}`}
      >
        <header>
          <h2>Resultado</h2>
          <span>{r.M} meses</span>
        </header>
        {v.tone !== "neutral" ? (
          <div
            className={`ai ${v.tone === "pos" ? "" : "alto"}`}
            data-testid="verdict"
          >
            <h3>{v.label}</h3>
            {v.misses.length ? (
              <p>{v.misses.join("; ")}.</p>
            ) : (
              <p>Todas as metas da conta foram atingidas.</p>
            )}
          </div>
        ) : null}
        {body}
      </section>
      <section className="sec" style={{ marginTop: 28 }}>
        <h2>Pontos de atenção</h2>
        {quickNotes(c).map(([t, x]) => (
          <div className="ai" key={t}>
            <h3>{t}</h3>
            <p>{x}</p>
          </div>
        ))}
        <p className="fine">
          Estimativa para decisão inicial, não substitui contador nem advogado.
        </p>
      </section>
    </div>
  );
}
