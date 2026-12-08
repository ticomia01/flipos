import { Suspense } from "react";
import { EDIT_ROLES } from "@/lib/backend/validate";
import { requireOrg } from "@/lib/session";
import { SupplierList } from "./SupplierList";

export default function Page() {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Fornecedores />
    </Suspense>
  );
}

async function Fornecedores() {
  const { backend, org } = await requireOrg();
  const list = await backend.listSuppliers(org.id);
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">FORNECEDORES</p>
          <h1>
            Fornecedores<b>da conta</b>
          </h1>
          <p className="sub">
            Cadastro único para todos os imóveis. Aparecem nas notas e
            pagamentos da obra.
          </p>
        </div>
      </div>
      <SupplierList initial={list} canEdit={EDIT_ROLES.includes(org.role)} />
    </section>
  );
}
