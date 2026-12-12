import { CURRENT_APP } from "../apps";
/**
 * Cookies de session Supabase.
 *  - client & pro : même nom ; si NEXT_PUBLIC_COOKIE_DOMAIN est défini (ex. « .congoconnect.cg »), la session est PARTAGÉE
 *    entre les deux apps (bascule client → pro sans se reconnecter). Sans domaine : sessions séparées par application.
 *  - admin : nom différent et JAMAIS de domaine partagé → session d'administration isolée du site public.
 */
export function authCookieOptions(): { name: string; domain?: string } {
  if (CURRENT_APP === "admin") return { name: "sb-cc-admin-auth-token" };
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined;
  return domain ? { name: "sb-cc-auth-token", domain } : { name: "sb-cc-auth-token" };
}
