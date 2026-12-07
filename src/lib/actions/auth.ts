"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE, ORG_COOKIE } from "../backend";
import { firebaseEnabled, SESSION_COOKIE } from "../firebase/env";

export type FormState = { error?: string; info?: string };

/** Modo demonstração: entra só com o e-mail, sem senha nem link. */
export async function signInDemo(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  if (firebaseEnabled()) return { error: "Use o Google ou o link por e-mail." };
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Digite um e-mail válido." };
  (await cookies()).set(DEMO_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect("/painel");
}

export async function signOut() {
  const c = await cookies();
  c.delete(ORG_COOKIE);
  c.delete(SESSION_COOKIE);
  c.delete(DEMO_COOKIE);
  redirect("/entrar");
}
