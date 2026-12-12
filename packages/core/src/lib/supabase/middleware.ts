import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions } from "./cookies";

/** Middleware commun : rafraîchit la session et protège les préfixes de l'application courante. */
export async function runMiddleware(request: NextRequest, protectedPrefixes: string[]) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const { pathname } = request.nextUrl;
  const needsAuth = protectedPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));
  let response = NextResponse.next({ request });
  const toLogin = (extra = "") => { const l = new URL("/connexion", request.url); if (extra) l.searchParams.set("config", "1"); else l.searchParams.set("next", pathname + request.nextUrl.search); return NextResponse.redirect(l); };

  if (!url || !anon) return needsAuth ? toLogin("1") : response;
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  if (!hasAuthCookie) return needsAuth ? toLogin() : response;

  // getUser() valide le jeton auprès de Supabase Auth (et le rafraîchit si besoin).
  const supabase = createServerClient(url, anon, {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && needsAuth) return toLogin();
  return response;
}
