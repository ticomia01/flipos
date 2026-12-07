import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/routes";
import { DEMO_COOKIE, SESSION_COOKIE } from "@/lib/firebase/env";

/** Checagem otimista: sem cookie de sessão vai para /entrar. A sessão é validada de verdade no servidor (Admin SDK). */
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const loggedIn =
    !!request.cookies.get(SESSION_COOKIE)?.value ||
    !!request.cookies.get(DEMO_COOKIE)?.value;
  if (!loggedIn && !isPublicPath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
