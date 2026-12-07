"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  sendSignInLinkToEmail,
  signInWithPopup,
} from "firebase/auth";
import { signInDemo, type FormState } from "@/lib/actions/auth";
import { clientAuth, startSession } from "@/lib/firebase/client";

export const LINK_EMAIL_KEY = "flipos-link-email";
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function DemoForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(
    signInDemo,
    {},
  );
  return (
    <form action={action} style={{ display: "grid", gap: 14 }}>
      <div>
        <label htmlFor="email">Seu e-mail (modo demonstração)</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@empresa.com.br"
          required
        />
      </div>
      <button className="btn" type="submit" disabled={pending}>
        Entrar
      </button>
      {state.error ? (
        <p className="alert" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

function FirebaseForms({ next }: { next: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string>();
  const [info, setInfo] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function google() {
    setErr(undefined);
    setBusy(true);
    try {
      const cred = await signInWithPopup(
        clientAuth(),
        new GoogleAuthProvider(),
      );
      if (!(await startSession(await cred.user.getIdToken())))
        throw new Error("sessão");
      router.replace(next);
    } catch (e) {
      const code = (e as { code?: string }).code;
      setErr(
        code === "auth/popup-closed-by-user"
          ? undefined
          : "Não foi possível entrar com o Google. Tente de novo.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function emailLink(form: FormData) {
    const email = String(form.get("email") ?? "").trim();
    setErr(undefined);
    if (!validEmail(email)) return setErr("Digite um e-mail válido.");
    setBusy(true);
    try {
      await sendSignInLinkToEmail(clientAuth(), email, {
        url: `${location.origin}/entrar/link?next=${encodeURIComponent(next)}`,
        handleCodeInApp: true,
      });
      localStorage.setItem(LINK_EMAIL_KEY, email);
      setInfo(
        `Enviamos um link de acesso para ${email}. Abra o e-mail neste aparelho.`,
      );
    } catch {
      setErr("Não foi possível enviar o link. Tente de novo em instantes.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <button className="btn" type="button" onClick={google} disabled={busy}>
        Entrar com Google
      </button>
      <form action={emailLink} style={{ display: "grid", gap: 14 }}>
        <div>
          <label htmlFor="email">Ou receba um link por e-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@empresa.com.br"
            required
          />
        </div>
        <button className="ghost" type="submit" disabled={busy}>
          Enviar link de acesso
        </button>
      </form>
      {err ? (
        <p className="alert" role="alert">
          {err}
        </p>
      ) : null}
      {info ? (
        <p className="sub" role="status">
          {info}
        </p>
      ) : null}
    </div>
  );
}

export function LoginForms({
  firebase,
  next,
}: {
  firebase: boolean;
  next: string;
}) {
  return firebase ? <FirebaseForms next={next} /> : <DemoForm />;
}
