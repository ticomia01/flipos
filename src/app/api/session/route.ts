import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";
import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/firebase/env";

/** Recebe o token do Firebase Auth recém-obtido e devolve um cookie de sessão httpOnly. */
export async function POST(req: NextRequest) {
  let idToken: unknown;
  try {
    ({ idToken } = await req.json());
  } catch {
    return NextResponse.json({ error: "pedido inválido" }, { status: 400 });
  }
  if (typeof idToken !== "string")
    return NextResponse.json({ error: "pedido inválido" }, { status: 400 });
  try {
    const decoded = await adminAuth().verifyIdToken(idToken);
    // só aceita login feito há menos de 5 minutos
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60)
      return NextResponse.json({ error: "login antigo" }, { status: 401 });
    const expiresIn = SESSION_DAYS * 24 * 60 * 60 * 1000;
    const cookie = await adminAuth().createSessionCookie(idToken, {
      expiresIn,
    });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, cookie, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: expiresIn / 1000,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "token inválido" }, { status: 401 });
  }
}
