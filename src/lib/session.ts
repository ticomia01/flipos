import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getBackend, ORG_COOKIE } from "./backend";
import type { Backend, Org, User } from "./backend/types";

export type Session = {
  backend: Backend;
  user: User;
  orgs: Org[];
  org: Org | null;
};

/** Usuário logado e conta atual. Sem login → /entrar. */
export async function requireSession(): Promise<Session> {
  const backend = await getBackend();
  const user = await backend.getUser();
  if (!user) redirect("/entrar");
  const orgs = await backend.myOrgs();
  const want = (await cookies()).get(ORG_COOKIE)?.value;
  const org = orgs.find((o) => o.id === want) ?? orgs[0] ?? null;
  return { backend, user, orgs, org };
}

/** Como requireSession, mas exige uma conta (senão manda para o onboarding). */
export async function requireOrg(): Promise<Session & { org: Org }> {
  const s = await requireSession();
  if (!s.org) redirect("/onboarding");
  return s as Session & { org: Org };
}
