import "server-only";
import { createClient } from "@supabase/supabase-js";
import { hasServiceKey, urlOrPlaceholder } from "./env";

/** Clé SERVICE : contourne la RLS. Serveur uniquement (jamais importé côté client : `server-only`). */
export function createAdminClient() {
  if (!hasServiceKey()) return null;
  return createClient(urlOrPlaceholder(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}
