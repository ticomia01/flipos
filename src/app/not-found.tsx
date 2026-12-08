import Link from "next/link";

export default function NotFound() {
  return (
    <section className="view" style={{ padding: 40 }}>
      <h1>
        Página<b>não encontrada</b>
      </h1>
      <p className="sub">O endereço não existe ou você não tem acesso.</p>
      <Link className="btn" href="/painel">
        Ir para o painel
      </Link>
    </section>
  );
}
