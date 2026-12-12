import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { anonOrPlaceholder, urlOrPlaceholder } from "./env";
import { authCookieOptions } from "./cookies";

/** Client lié à la session de l'utilisateur (cookies) : la RLS s'applique avec son identité. */
export async function createClient() {
  const store = await cookies();
  return createServerClient(urlOrPlaceholder(), anonOrPlaceholder(), {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* appelé depuis un Server Component : ignoré */ } },
    },
  });
}

/** Client anonyme SANS cookies : pour les données publiques (permet cache/ISR). */
export function createPublicClient() {
  return createJsClient(urlOrPlaceholder(), anonOrPlaceholder(), { auth: { persistSession: false, autoRefreshToken: false } });
}
