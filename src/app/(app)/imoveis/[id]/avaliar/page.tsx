import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { requireOrg } from "@/lib/session";
import { AvaliarWorkspace } from "@/components/avaliar/AvaliarWorkspace";
import { FichaHeader } from "../FichaHeader";

export default function Page({ params }: PageProps<"/imoveis/[id]/avaliar">) {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Avaliar params={params} />
    </Suspense>
  );
}

async function Avaliar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { backend, org } = await requireOrg();
  const p = await backend.getProperty(id);
  if (!p) notFound();
  const [scenarios, data] = await Promise.all([
    backend.listScenarios(id),
    backend.getModule(id, "avaliar"),
  ]);
  return (
    <section className="view">
      <FichaHeader p={p} />
      <AvaliarWorkspace
        prop={{ id: p.id, name: p.name, modality: p.modality }}
        scenarios={scenarios}
        initial={data}
        orgParams={org.params}
        canEdit={EDIT_ROLES.includes(org.role)}
      />
    </section>
  );
}
