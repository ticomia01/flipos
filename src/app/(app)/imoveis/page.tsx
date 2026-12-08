import Link from "next/link";
import { KINDS, MODALITIES, OBJECTIVES } from "@/lib/backend/types";
import { fmtDate } from "@/engine/format";
import { requireOrg } from "@/lib/session";
import { NewPropertyForm } from "./NewPropertyForm";
import { PhaseSelect } from "./PhaseSelect";

export default async function Imoveis() {
  const { backend, org } = await requireOrg();
  const props = await backend.listProperties(org.id);
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">IMÓVEIS</p>
          <h1>
            Imóveis<b>da conta</b>
          </h1>
          <p className="sub">
            Vendidos e descartados ficam arquivados e não contam no limite
            {org.plan === "free" ? " de 1 imóvel ativo do plano grátis" : ""}.
          </p>
        </div>
      </div>
      {props.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Imóvel</th>
                <th>Tipo</th>
                <th>Objetivo</th>
                <th>Compra</th>
                <th>Fase</th>
                <th>Cadastro</th>
              </tr>
            </thead>
            <tbody>
              {props.map((p) => (
                <tr key={p.id}>
                  <td className="w">
                    <Link href={`/imoveis/${p.id}`} style={{ fontWeight: 600 }}>
                      {p.name}
                    </Link>
                    {p.city ? (
                      <span className="c">
                        {" "}
                        · {[p.city, p.uf].filter(Boolean).join("/")}
                      </span>
                    ) : null}
                  </td>
                  <td>{KINDS[p.kind]}</td>
                  <td>{OBJECTIVES[p.objective]}</td>
                  <td>{MODALITIES[p.modality]}</td>
                  <td style={{ minWidth: 200 }}>
                    <PhaseSelect id={p.id} phase={p.phase} name={p.name} />
                  </td>
                  <td className="c">{fmtDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="c">Nenhum imóvel ainda. Cadastre o primeiro abaixo.</p>
      )}
      <section className="sec" style={{ marginTop: 40 }}>
        <h2>Novo imóvel</h2>
        <div style={{ marginTop: 14 }}>
          <NewPropertyForm />
        </div>
      </section>
    </section>
  );
}
