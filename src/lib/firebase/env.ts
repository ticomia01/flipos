/** Configuração pública do app web do Firebase (Console → Configurações do projeto → Seus apps). */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

/** Firebase só é usado quando configurado e fora do modo E2E; senão o app roda em modo demonstração. */
export const firebaseEnabled = () =>
  !!firebaseConfig.apiKey &&
  !!firebaseConfig.projectId &&
  process.env.NEXT_PUBLIC_E2E !== "1";

/** Nome exigido pelo Firebase Hosting/App Hosting para o cookie chegar ao servidor. */
export const SESSION_COOKIE = "__session";
export const DEMO_COOKIE = "flipos_demo_email";
export const SESSION_DAYS = 14;
