import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/routes";
import { supabaseEnabled } from "@/lib/supabase/env";
import { refreshSession } from "@/lib/supabase/proxy";

const DEMO_COOKIE = "flipos_demo_email";

/** Checagem otimista de login: renova a sessão e manda quem não entrou para /entrar. As permissões de verdade ficam no banco (RLS). */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  let response = NextResponse.next({ request });
  let loggedIn: boolean;
  if (supabaseEnabled()) {
    const r = await refreshSession(request);
    response = r.response;
    loggedIn = !!r.user;
  } else loggedIn = !!request.cookies.get(DEMO_COOKIE)?.value;
  if (!loggedIn && !isPublicPath(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
