import Link from "next/link";
import { isActivePhase, PHASES, type Phase } from "@/lib/backend/types";
import { requireOrg } from "@/lib/session";

export default async function Painel() {
  const { backend, org } = await requireOrg();
  const props = await backend.listProperties(org.id);
  const active = props.filter((p) => isActivePhase(p.phase));
  const byPhase = (Object.keys(PHASES) as Phase[]).map((k) => ({
    k,
    n: props.filter((p) => p.phase === k).length,
  }));
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">PAINEL</p>
          <h1>
            {org.name}
            <b>visão geral</b>
          </h1>
          <p className="sub">
            Cada imóvel avança da oportunidade à venda. Os números de obra,
            viabilidade e lucro entram nas próximas etapas.
          </p>
        </div>
        <div className="acts">
          <Link className="btn" href="/imoveis">
            Cadastrar imóvel
          </Link>
        </div>
      </div>
      <div className="kpis">
        <div className="kpi">
          <p className="eyebrow">IMÓVEIS ATIVOS</p>
          <p className="v">
            {active.length}
            {org.plan === "free" ? (
              <span style={{ fontSize: 14, color: "var(--dim)" }}>
                {" "}
                de 1 no grátis
              </span>
            ) : null}
          </p>
        </div>
        <div className="kpi">
          <p className="eyebrow">ARQUIVADOS</p>
          <p className="v">{props.length - active.length}</p>
        </div>
        <div className="kpi">
          <p className="eyebrow">PLANO</p>
          <p className="v">{org.plan === "pro" ? "Pro" : "Grátis"}</p>
        </div>
      </div>
      <section className="sec" style={{ marginTop: 40 }}>
        <h2>Funil</h2>
        <div className="rows" style={{ marginTop: 14 }}>
          {byPhase.map(({ k, n }) => (
            <div className="r" key={k}>
              <span className="n">{PHASES[k]}</span>
              <span className="val">{n}</span>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
