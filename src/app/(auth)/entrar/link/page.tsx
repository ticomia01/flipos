"use client";
import { useEffect, useState } from "react";
import { isSignInWithEmailLink, signInWithEmailLink } from "firebase/auth";
import { clientAuth, startSession } from "@/lib/firebase/client";
import { LINK_EMAIL_KEY } from "../LoginForms";

/** Destino do link mágico: conclui o login e cria a sessão. */
export default function LinkLogin() {
  const [askEmail, setAskEmail] = useState(false);
  const [err, setErr] = useState<string>();

  async function finish(email: string) {
    try {
      const cred = await signInWithEmailLink(
        clientAuth(),
        email,
        location.href,
      );
      localStorage.removeItem(LINK_EMAIL_KEY);
      if (!(await startSession(await cred.user.getIdToken())))
        throw new Error("sessão");
      const next = new URL(location.href).searchParams.get("next");
      location.replace(next && /^\/(?!\/)/.test(next) ? next : "/painel");
    } catch {
      location.replace("/entrar?erro=link");
    }
  }

  useEffect(() => {
    const auth = clientAuth();
    if (!isSignInWithEmailLink(auth, location.href)) {
      location.replace("/entrar?erro=link");
      return;
    }
    const saved = localStorage.getItem(LINK_EMAIL_KEY);
    if (saved) void finish(saved);
    else setAskEmail(true); // eslint-disable-line react-hooks/set-state-in-effect -- link aberto em outro aparelho
  }, []);

  return (
    <main className="auth">
      <div className="auth-card">
        {askEmail ? (
          <form
            action={(f) => {
              const e = String(f.get("email") ?? "").trim();
              if (!e) return setErr("Digite o e-mail que recebeu o link.");
              void finish(e);
            }}
            style={{ display: "grid", gap: 14 }}
          >
            <div>
              <label htmlFor="email">
                Confirme o e-mail que recebeu o link
              </label>
              <input id="email" name="email" type="email" required />
            </div>
            <button className="btn" type="submit">
              Entrar
            </button>
            {err ? (
              <p className="alert" role="alert">
                {err}
              </p>
            ) : null}
          </form>
        ) : (
          <p className="c">Entrando…</p>
        )}
      </div>
    </main>
  );
}
