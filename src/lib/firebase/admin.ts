import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { firebaseConfig } from "./env";

/** No App Hosting as credenciais vêm do ambiente; fora dele, FIREBASE_SERVICE_ACCOUNT (JSON) ou o emulador. */
function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT;
  return initializeApp({
    projectId: firebaseConfig.projectId || undefined,
    ...(sa ? { credential: cert(JSON.parse(sa)) } : {}),
  });
}

export const adminAuth = () => getAuth(app());
export const adminDb = () => getFirestore(app());
