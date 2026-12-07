import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScenarioWorkspace } from "@/components/calc/ScenarioWorkspace";
import { OBJECTIVES, MODALITIES, KINDS } from "@/lib/backend/types";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { requireOrg } from "@/lib/session";
import { PhaseSelect } from "../PhaseSelect";
import { PropertyForm } from "./PropertyForm";

export default function Page({ params }: PageProps<"/imoveis/[id]">) {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Ficha params={params} />
    </Suspense>
  );
}

async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { backend, org } = await requireOrg();
  const p = await backend.getProperty(id);
  if (!p) notFound();
  const scenarios = await backend.listScenarios(id);
  const canEdit = EDIT_ROLES.includes(org.role);
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">
            <Link href="/imoveis">IMÓVEIS</Link> · FICHA
          </p>
          <h1>
            {p.name}
            <b>{[KINDS[p.kind], p.city].filter(Boolean).join(" · ")}</b>
          </h1>
          <p className="sub">
            {OBJECTIVES[p.objective]} · {MODALITIES[p.modality]}
          </p>
        </div>
        <div className="acts" style={{ minWidth: 220 }}>
          <PhaseSelect id={p.id} phase={p.phase} name={p.name} />
        </div>
      </div>
      <section className="sec">
        <h2>Dados do imóvel</h2>
        <div style={{ marginTop: 14 }}>
          <PropertyForm p={p} canEdit={canEdit} />
        </div>
      </section>
      <section style={{ marginTop: 48 }}>
        <h2 style={{ marginBottom: 14 }}>Cenários do negócio</h2>
        <ScenarioWorkspace
          propId={p.id}
          initial={scenarios}
          orgParams={org.params}
          canEdit={canEdit}
        />
      </section>
    </section>
  );
}
