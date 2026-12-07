import { Suspense } from "react";
import { supabaseEnabled } from "@/lib/supabase/env";
import { LoginForms } from "./LoginForms";

const ERR: Record<string, string> = {
  google: "Não foi possível entrar com o Google. Tente de novo.",
  link: "O link expirou ou já foi usado. Peça outro.",
};

export default function Entrar({ searchParams }: PageProps<"/entrar">) {
  return (
    <Suspense>
      <EntrarView searchParams={searchParams} />
    </Suspense>
  );
}

async function EntrarView({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const sp = await searchParams;
  const erro = typeof sp.erro === "string" ? ERR[sp.erro] : undefined;
  const sb = supabaseEnabled();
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
        <LoginForms google={sb} demo={!sb} />
        {!sb ? (
          <p className="fine">
            Modo demonstração: os dados ficam só neste servidor e somem quando
            ele reinicia.
          </p>
        ) : null}
      </div>
    </main>
  );
}
