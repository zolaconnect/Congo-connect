/** Les trois applications CONGO CONNECT partagent la même base Supabase mais sont déployées séparément. */
export type AppName = "client" | "pro" | "admin";
// Accès littéraux obligatoires : Next remplace process.env.NEXT_PUBLIC_* au build.
export const CURRENT_APP: AppName = (process.env.NEXT_PUBLIC_APP as AppName) || "client";
const strip = (u: string) => u.replace(/\/$/, "");
export const APP_URLS: Record<AppName, string> = {
  client: strip(process.env.NEXT_PUBLIC_CLIENT_URL || "http://localhost:3000"),
  pro: strip(process.env.NEXT_PUBLIC_PRO_URL || "http://localhost:3001"),
  admin: strip(process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002"),
};
export const appUrl = (app: AppName, path = "") => `${APP_URLS[app]}${path}`;
export const SELF_URL = APP_URLS[CURRENT_APP];
/** Application « propriétaire » d'un rôle. */
export const appForRole = (role: string): AppName => (role === "customer" ? "client" : role === "provider" ? "pro" : "admin");
export const HOME_PATH: Record<AppName, string> = { client: "/espace-client", pro: "/espace-prestataire", admin: "/admin" };
/** URL absolue de l'espace d'un rôle (peut pointer vers une autre application). */
export const homeUrlFor = (role: string) => appUrl(appForRole(role), HOME_PATH[appForRole(role)]);
export const APP_LABEL: Record<AppName, string> = { client: "CONGO CONNECT", pro: "CONGO CONNECT Pro", admin: "CONGO CONNECT Administration" };
