"use client";
import { useMemo, useState } from "react";
import { projectCalc } from "@/engine/budget";
import { makeCtx } from "@/engine/params";
import type { Scenario } from "@/lib/backend/types";
import { toProject, type ObraData, type Supplier } from "@/modules/obra";
import { SaveBar } from "@/components/ui/SaveBar";
import { useModule } from "@/components/ui/useModule";
import { BudgetTab } from "./BudgetTab";
import { DiaryTab } from "./DiaryTab";
import { InvoicesTab } from "./InvoicesTab";
import { RoomsTab } from "./RoomsTab";
import { ScheduleTab } from "./ScheduleTab";
import { SummaryTab } from "./SummaryTab";
import { todayLocal } from "./shared";

const TABS = {
  resumo: "Resumo",
  comodos: "Cômodos",
  orcamento: "Orçamento",
  notas: "Notas e pagamentos",
  cronograma: "Cronograma",
  diario: "Diário",
} as const;
type Tab = keyof typeof TABS;

/**
 * Aba Obra do imóvel. Tudo é editado num rascunho no navegador e salvo de uma vez
 * (barra no rodapé). Os números vêm do motor do v9 (`projectCalc`).
 */
export function ObraWorkspace({
  prop,
  initial,
  suppliers,
  base,
  orgParams,
  canEdit,
}: {
  prop: { id: string; name: string; area: number | null; uf: string | null };
  initial: ObraData;
  suppliers: Supplier[];
  base?: Scenario;
  orgParams: Record<string, number | string>;
  canEdit: boolean;
}) {
  const m = useModule(prop.id, "obra", initial);
  const [tab, setTab] = useState<Tab>(
    initial.rooms.length ? "resumo" : "comodos",
  );
  const ctx = useMemo(
    () =>
      makeCtx({
        orgParams,
        today: todayLocal(),
        supplierName: (id) => suppliers.find((s) => s.id === id)?.name,
      }),
    [orgParams, suppliers],
  );
  const pc = useMemo(
    () => projectCalc(ctx, toProject(prop, m.draft)),
    [ctx, prop, m.draft],
  );
  const p = { o: m.draft, set: m.update, ro: !canEdit, ctx, pc, suppliers };

  return (
    <div>
      <nav className="tabs sub" role="tablist" aria-label="Obra">
        {(Object.keys(TABS) as Tab[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
          >
            {TABS[k]}
          </button>
        ))}
      </nav>
      {tab === "resumo" ? (
        <SummaryTab {...p} propId={prop.id} base={base} dirty={m.dirty} />
      ) : null}
      {tab === "comodos" ? <RoomsTab {...p} /> : null}
      {tab === "orcamento" ? <BudgetTab {...p} /> : null}
      {tab === "notas" ? <InvoicesTab {...p} /> : null}
      {tab === "cronograma" ? <ScheduleTab {...p} /> : null}
      {tab === "diario" ? <DiaryTab {...p} /> : null}
      {canEdit ? (
        <SaveBar
          dirty={m.dirty}
          pending={m.pending}
          onSave={m.save}
          onUndo={m.undo}
          msg={m.msg}
          label="Salvar obra"
        />
      ) : (
        <p className="fine">
          Você pode ver a obra, mas não editar nesta conta.
        </p>
      )}
    </div>
  );
}
