import { Suspense } from "react";
import { firebaseEnabled } from "@/lib/firebase/env";
import { safeNext } from "@/lib/routes";
import { LoginForms } from "./LoginForms";

const ERR: Record<string, string> = {
  link: "O link expirou ou já foi usado. Peça outro.",
};

export default function Entrar({ searchParams }: PageProps<"/entrar">) {
  return (
    <Suspense>
      <EntrarView searchParams={searchParams} />
    </Suspense>
  );
}

async function EntrarView({
  searchParams,
}: Pick<PageProps<"/entrar">, "searchParams">) {
  const sp = await searchParams;
  const erro = typeof sp.erro === "string" ? ERR[sp.erro] : undefined;
  const fb = firebaseEnabled();
  return (
    <main className="auth">
      <div className="auth-card">
        <div>
          <p className="eyebrow">DO ANÚNCIO À VENDA</p>
          <h1>
            Flip<b>OS</b>
          </h1>
          <p className="sub">
            Achar, avaliar, comprar, reformar e vender imóveis num lugar só, com
            o lucro sempre à vista.
          </p>
        </div>
        {erro ? (
          <p className="alert" role="alert">
            {erro}
          </p>
        ) : null}
        <LoginForms firebase={fb} next={safeNext(sp.next)} />
        {!fb ? (
          <p className="fine">
            Modo demonstração: os dados ficam só neste servidor e somem quando
            ele reinicia.
          </p>
        ) : null}
      </div>
    </main>
  );
}
