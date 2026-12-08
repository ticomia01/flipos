import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { requireOrg } from "@/lib/session";
import { ObraWorkspace } from "@/components/obra/ObraWorkspace";
import { FichaHeader } from "../FichaHeader";

export default function Page({ params }: PageProps<"/imoveis/[id]/obra">) {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Obra params={params} />
    </Suspense>
  );
}

async function Obra({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { backend, org } = await requireOrg();
  const p = await backend.getProperty(id);
  if (!p) notFound();
  const [data, suppliers, scenarios] = await Promise.all([
    backend.getModule(id, "obra"),
    backend.listSuppliers(org.id),
    backend.listScenarios(id),
  ]);
  return (
    <section className="view">
      <FichaHeader p={p} />
      <ObraWorkspace
        prop={{ id: p.id, name: p.name, area: p.area, uf: p.uf }}
        initial={data}
        suppliers={suppliers}
        base={scenarios[0]}
        orgParams={org.params}
        canEdit={EDIT_ROLES.includes(org.role)}
      />
    </section>
  );
}
