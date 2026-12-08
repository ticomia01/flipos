import { Suspense } from "react";
import { requireOrg } from "@/lib/session";
import { ADMIN_ROLES } from "@/lib/backend/validate";
import { ParamsForm } from "./ParamsForm";

export default function Page() {
  return (
    <Suspense fallback={<p className="c">Carregando…</p>}>
      <Config />
    </Suspense>
  );
}

async function Config() {
  const { org } = await requireOrg();
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">CONFIGURAÇÕES</p>
          <h1>
            {org.name}
            <b>metas e parâmetros</b>
          </h1>
          <p className="sub">
            Valem para todos os imóveis e para a calculadora desta conta. Campo
            vazio usa o padrão, mostrado em cinza. Plano{" "}
            {org.plan === "pro" ? "Pro" : "grátis"}.
          </p>
        </div>
      </div>
      <ParamsForm
        params={org.params}
        canEdit={ADMIN_ROLES.includes(org.role)}
      />
    </section>
  );
}
