"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE, ORG_COOKIE } from "../backend";
import { createSupabaseServer } from "../supabase/server";
import { supabaseEnabled } from "../supabase/env";

export type FormState = { error?: string; info?: string };

async function origin() {
  const h = await headers();
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`
  );
}

export async function signInWithGoogle() {
  const sb = await createSupabaseServer();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback` },
  });
  if (error || !data.url) redirect("/entrar?erro=google");
  redirect(data.url);
}

export async function signInWithEmail(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Digite um e-mail válido." };
  if (!supabaseEnabled()) {
    (await cookies()).set(DEMO_COOKIE, email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    redirect("/painel");
  }
  const sb = await createSupabaseServer();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await origin()}/auth/callback` },
  });
  if (error)
    return {
      error: "Não foi possível enviar o link. Tente de novo em instantes.",
    };
  return {
    info: `Enviamos um link de acesso para ${email}. Abra o e-mail neste aparelho.`,
  };
}

export async function signOut() {
  const c = await cookies();
  c.delete(ORG_COOKIE);
  if (supabaseEnabled()) await (await createSupabaseServer()).auth.signOut();
  else c.delete(DEMO_COOKIE);
  redirect("/entrar");
}
