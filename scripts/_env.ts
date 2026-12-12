import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";

/** Charge .env.local (sans dépendance) puis crée un client SERVICE. À exécuter uniquement sur votre machine. */
export function serviceClient() {
  for (const f of [".env.local", ".env"]) if (existsSync(f)) for (const l of readFileSync(f, "utf8").split("\n")) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes("xxxxxxxx")) { console.error("✘ NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être définies dans .env.local"); process.exit(1); }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
