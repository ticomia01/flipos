const PUBLIC = [
  /^\/entrar(\/|$)/,
  /^\/auth\//,
  /^\/dev\//,
  /^\/_next\//,
  /^\/favicon/,
  /\.(svg|png|jpg|ico|webp|txt)$/,
];
export const isPublicPath = (path: string) => PUBLIC.some((r) => r.test(path));
