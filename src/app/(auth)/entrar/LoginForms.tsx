"use client";
import { useActionState } from "react";
import {
  signInWithEmail,
  signInWithGoogle,
  type FormState,
} from "@/lib/actions/auth";

export function LoginForms({
  google,
  demo,
}: {
  google: boolean;
  demo: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signInWithEmail,
    {},
  );
  return (
    <div style={{ display: "grid", gap: 22 }}>
      {google ? (
        <form action={signInWithGoogle}>
          <button
            className="btn"
            type="submit"
            style={{ width: "100%", boxSizing: "border-box" }}
          >
            Entrar com Google
          </button>
        </form>
      ) : null}
      <form action={action} style={{ display: "grid", gap: 14 }}>
        <div>
          <label htmlFor="email">
            {demo
              ? "Seu e-mail (modo demonstração)"
              : "Ou receba um link por e-mail"}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@empresa.com.br"
            required
          />
        </div>
        <button
          className={google ? "ghost" : "btn"}
          type="submit"
          disabled={pending}
        >
          {demo ? "Entrar" : pending ? "Enviando…" : "Enviar link de acesso"}
        </button>
        {state.error ? (
          <p className="alert" role="alert">
            {state.error}
          </p>
        ) : null}
        {state.info ? (
          <p className="sub" role="status">
            {state.info}
          </p>
        ) : null}
      </form>
    </div>
  );
}
