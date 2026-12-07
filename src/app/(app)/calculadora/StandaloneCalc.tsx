"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { makeCtx } from "@/engine/params";
import { QUICK_DEFAULTS, type QuickInput } from "@/engine/quick";
import { goalsFrom } from "@/engine/verdict";
import { QuickForm } from "@/components/calc/QuickForm";
import { Results } from "@/components/calc/Results";
import { createFromCalcAction } from "@/lib/actions/property";

export const DRAFT_KEY = "flipos-calc-draft";

function loadDraft(): QuickInput {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...QUICK_DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return QUICK_DEFAULTS;
}

/** Calculadora rápida, sem imóvel. O rascunho fica neste aparelho até virar imóvel. */
export function StandaloneCalc({
  orgParams,
  canCreate,
}: {
  orgParams: Record<string, number | string>;
  canCreate: boolean;
}) {
  const router = useRouter();
  const ctx = useMemo(() => makeCtx({ orgParams }), [orgParams]);
  const goals = useMemo(() => goalsFrom(orgParams), [orgParams]);
  const [c, setC] = useState<QuickInput | null>(null);
  const [err, setErr] = useState<string>();
  const [pending, start] = useTransition();

  // Lê o rascunho só no navegador (localStorage não existe no servidor).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setC(loadDraft());
  }, []);
  const update = (v: QuickInput) => {
    setC(v);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(v));
    } catch {}
  };

  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">CALCULADORA</p>
          <h1>
            Calculadora<b>do negócio</b>
          </h1>
          <p className="sub">
            Uma ideia rápida antes de cadastrar o imóvel: compra (mercado, banco
            ou leilão), reforma por m² e resultado para vender ou para morar,
            com o veredito das metas da conta.
          </p>
        </div>
        <div className="acts">
          <button
            className="ghost"
            type="button"
            onClick={() => update(QUICK_DEFAULTS)}
          >
            Limpar
          </button>
          {canCreate ? (
            <button
              className="btn"
              type="button"
              disabled={pending || !c}
              onClick={() =>
                c &&
                start(async () => {
                  const r = await createFromCalcAction(c);
                  if (!r.ok) return setErr(r.error);
                  localStorage.removeItem(DRAFT_KEY);
                  router.push(`/imoveis/${r.data}`);
                })
              }
            >
              Criar imóvel com este cenário
            </button>
          ) : null}
        </div>
      </div>
      {err ? (
        <p className="alert" role="alert">
          {err}
        </p>
      ) : null}
      {c ? (
        <div className="grid2" style={{ marginTop: 10, alignItems: "start" }}>
          <QuickForm value={c} onChange={update} />
          <div style={{ position: "sticky", top: 16 }}>
            <Results input={c} ctx={ctx} goals={goals} />
          </div>
        </div>
      ) : (
        <p className="c">Carregando…</p>
      )}
    </section>
  );
}
