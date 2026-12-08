import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ScenarioWorkspace } from "@/components/calc/ScenarioWorkspace";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { requireOrg } from "@/lib/session";
import { FichaHeader } from "./FichaHeader";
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
      <FichaHeader p={p} />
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
