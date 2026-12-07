import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { OrgForm } from "./OrgForm";

export default async function Onboarding() {
  const { org } = await requireSession();
  if (org) redirect("/painel");
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">PRIMEIRO ACESSO</p>
          <h1>
            Crie sua<b>conta</b>
          </h1>
          <p className="sub">
            A conta guarda seus imóveis, parâmetros e equipe. No plano grátis
            você tem tudo para 1 imóvel ativo.
          </p>
        </div>
      </div>
      <OrgForm />
    </section>
  );
}
