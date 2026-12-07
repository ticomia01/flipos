import "server-only";
import { cookies } from "next/headers";
import { adminAuth, adminDb } from "../firebase/admin";
import { DEMO_COOKIE, firebaseEnabled, SESSION_COOKIE } from "../firebase/env";
import { firestoreBackend } from "./firestore";
import { memoryBackend } from "./memory";
import type { Backend, User } from "./types";

export { DEMO_COOKIE };
export const ORG_COOKIE = "flipos_org";

async function sessionUser(cookie: string | undefined): Promise<User | null> {
  if (!cookie) return null;
  try {
    const t = await adminAuth().verifySessionCookie(cookie, true);
    return {
      id: t.uid,
      email: t.email ?? null,
      name: (t.name as string) || (t.email ?? "").split("@")[0] || "Você",
    };
  } catch {
    return null;
  }
}

export async function getBackend(): Promise<Backend> {
  const c = await cookies();
  if (firebaseEnabled())
    return firestoreBackend(
      adminDb(),
      await sessionUser(c.get(SESSION_COOKIE)?.value),
    );
  return memoryBackend(c.get(DEMO_COOKIE)?.value ?? null);
}
