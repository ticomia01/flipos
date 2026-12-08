import Link from "next/link";

export default function NotFound() {
  return (
    <section className="view">
      <div className="head">
        <div>
          <p className="eyebrow">IMÓVEIS</p>
          <h1>
            Imóvel<b>não encontrado</b>
          </h1>
          <p className="sub">
            Ele pode ter sido excluído ou pertence a outra conta.
          </p>
        </div>
      </div>
      <Link className="btn" href="/imoveis">
        Ver meus imóveis
      </Link>
    </section>
  );
}
