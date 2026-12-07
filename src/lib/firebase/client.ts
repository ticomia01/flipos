"use client";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, inMemoryPersistence, setPersistence } from "firebase/auth";
import { firebaseConfig } from "./env";

/** No navegador o Firebase Auth só serve para obter o token; a sessão de verdade é o cookie do servidor. */
export function clientAuth() {
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.languageCode = "pt";
  void setPersistence(auth, inMemoryPersistence);
  return auth;
}

/** Troca o token do Firebase pelo cookie de sessão. */
export async function startSession(idToken: string): Promise<boolean> {
  const r = await fetch("/api/session", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  return r.ok;
}
