import type { NextRequest } from "next/server";
import { runMiddleware } from "@/lib/supabase/middleware";

export function middleware(request: NextRequest) {
  return runMiddleware(request, ["/espace-prestataire", "/compte-suspendu", "/signaler"]);
}
export const config = { matcher: ["/((?!_next/static|_next/image|images/|icons/|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|avif|ico)$).*)"] };
