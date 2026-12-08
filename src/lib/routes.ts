const PUBLIC = [
  /^\/entrar(\/|$)/,
  /^\/api\/session$/,
  /^\/dev\//,
  /^\/_next\//,
  /^\/favicon/,
  /\.(svg|png|jpg|ico|webp|txt)$/,
];
export const isPublicPath = (path: string) => PUBLIC.some((r) => r.test(path));

/** Só aceita destinos internos depois do login (evita redirecionar para outro site). */
export const safeNext = (v: unknown) =>
  typeof v === "string" && /^\/(?!\/)/.test(v) ? v : "/painel";
