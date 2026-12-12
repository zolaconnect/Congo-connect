import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { isConfigured } from "./supabase/env";
import { homeUrlFor } from "./apps";

export type Role = "customer" | "provider" | "moderator" | "manager" | "super_admin";
export type Profile = {
  id: string; role: Role; status: "active" | "suspended" | "banned"; full_name: string; phone: string | null;
  phone_verified_at: string | null; avatar_url: string | null; city: string; email_notifications: boolean; is_demo: boolean;
};
export type Session = { userId: string; email: string; profile: Profile };
export const STAFF: Role[] = ["moderator", "manager", "super_admin"];

/** Session validée côté serveur (getUser) + profil. Mise en cache par requête. */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!isConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    if (!profile) return null;
    return { userId: user.id, email: user.email ?? "", profile: profile as Profile };
  } catch { return null; }
});

/** Espace d'un rôle : URL absolue (peut être dans une autre application). */
export const homePathFor = (role: Role) => homeUrlFor(role);
export const safeNext = (n: unknown, fallback = "/") => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : fallback);

/** Exige une session active (compte suspendu → page dédiée). */
export async function requireUser(next = "/"): Promise<Session> {
  const s = await getSession();
  if (!s) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  if (s.profile.status !== "active") {
    // Réactivation automatique si une suspension à durée limitée est échue
    if (s.profile.status === "suspended") {
      const supabase = await createClient();
      const { data } = await supabase.rpc("refresh_my_status");
      if (data === "active") return { ...s, profile: { ...s.profile, status: "active" } };
    }
    redirect("/compte-suspendu");
  }
  return s;
}

/** Vérifie le rôle CÔTÉ SERVEUR (en plus de la RLS en base). */
export async function requireRole(roles: Role[], next = "/"): Promise<Session> {
  const s = await requireUser(next);
  if (!roles.includes(s.profile.role)) redirect(homePathFor(s.profile.role));
  // Personnel : la double authentification (TOTP, niveau aal2) est OBLIGATOIRE, contrôlée ici et dans PostgreSQL (auth_role()).
  if (STAFF.includes(s.profile.role)) {
    const supabase = await createClient();
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.currentLevel !== "aal2") redirect(`/mfa?next=${encodeURIComponent(safeNext(next, "/admin"))}`);
  }
  return s;
}
