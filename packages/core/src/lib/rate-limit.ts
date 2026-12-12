import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { createAdminClient } from "./supabase/admin";

/**
 * Adresse IP du visiteur. On ne fait confiance qu'aux en-têtes posés par la plateforme d'hébergement
 * (Vercel écrase `x-vercel-forwarded-for` / `x-real-ip`). `x-forwarded-for` n'est utilisé qu'en dernier recours,
 * et on prend alors la DERNIÈRE valeur (ajoutée par le proxy le plus proche), jamais la première (falsifiable).
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const trusted = h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip");
  if (trusted) return trusted.split(",")[0].trim();
  const xff = h.get("x-forwarded-for")?.split(",").map((x) => x.trim()).filter(Boolean);
  return xff?.length ? xff[xff.length - 1] : "unknown";
}
export async function visitorKey(): Promise<string> {
  const h = await headers();
  const raw = `${await clientIp()}|${h.get("user-agent") ?? ""}`;
  return createHash("sha256").update(raw + (process.env.HASH_SALT ?? "cc")).digest("hex").slice(0, 40);
}

/**
 * Limiteur de débit persistant (table rate_limits, via la clé service). Retourne true si la requête est autorisée.
 * ÉCHEC FERMÉ en production : si la clé service est absente ou si la base ne répond pas, la requête est REFUSÉE
 * (sinon une panne désactiverait silencieusement la protection anti-force-brute). En développement seulement,
 * on laisse passer pour pouvoir travailler sans configuration.
 */
const STRICT = process.env.NODE_ENV === "production";
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) { if (STRICT) console.error("[rate-limit] SUPABASE_SERVICE_ROLE_KEY absente : requête refusée (échec fermé)."); return !STRICT; }
  const { data, error } = await admin.rpc("rate_limit_hit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
  if (error) { console.error("[rate-limit]", error.message); return !STRICT; }
  return data === true;
}
export const TOO_MANY = "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
