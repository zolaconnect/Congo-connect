"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isConfigured, SITE_URL } from "@/lib/supabase/env";
import { appForRole, appUrl, CURRENT_APP } from "@/lib/apps";
import { clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { homePathFor, safeNext, type Role } from "@/lib/auth";
import { fail, humanError, parseForm, success, type ActionState } from "./helpers";
import { loginSchema, password, signupSchema } from "@/lib/validators";
import { z } from "zod";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";

const NOT_CONFIGURED = fail("Base de données non configurée : voir le README.");

export async function signup(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!isConfigured()) return NOT_CONFIGURED;
  if (CURRENT_APP === "admin") return fail("Les comptes d'administration ne se créent pas ici.");
  const p = parseForm(signupSchema, fd); if (!p.ok) return p.state;
  // Le rôle est imposé par l'application, jamais par le navigateur : client → customer, pro → provider.
  const role: Role = CURRENT_APP === "pro" ? "provider" : "customer";
  if (!feature(await getSiteConfig(), role === "provider" ? "feature_provider_signup" : "feature_client_signup")) return fail("Les inscriptions sont momentanément fermées.");
  if (!(await rateLimit(`signup:${await clientIp()}`, 6, 3600))) return fail(TOO_MANY);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: p.data.email, password: p.data.password,
    options: { emailRedirectTo: `${SITE_URL}/auth/callback`, data: { full_name: p.data.full_name, role, phone: p.data.phone ?? "" } },
  });
  if (error) return fail(/already registered|already been registered/i.test(error.message) ? "Un compte existe déjà avec cet e-mail." : humanError(error));
  if (data.user && data.user.identities?.length === 0) return fail("Un compte existe déjà avec cet e-mail.");
  if (data.session) { revalidatePath("/", "layout"); redirect(homePathFor(role)); }
  return success("Compte créé. Consultez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.");
}

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!isConfigured()) return NOT_CONFIGURED;
  const p = parseForm(loginSchema, fd); if (!p.ok) return p.state;
  const ip = await clientIp();
  if (!(await rateLimit(`login:ip:${ip}`, 20, 600)) || !(await rateLimit(`login:email:${p.data.email}`, 6, 600))) return fail(TOO_MANY);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(p.data);
  if (error) return fail(/confirm/i.test(error.message) ? "Confirmez d'abord votre e-mail (lien reçu à l'inscription)." : "E-mail ou mot de passe incorrect.");
  const { data: prof } = await supabase.from("profiles").select("role,status").eq("id", data.user.id).single();
  const role = (prof?.role ?? "customer") as Role;
  revalidatePath("/", "layout");
  // Chaque rôle a son application. Un compte qui se connecte au mauvais endroit est orienté vers la bonne.
  if (appForRole(role) !== CURRENT_APP) {
    const target = appForRole(role);
    if (CURRENT_APP === "admin" || target === "admin" || !process.env.NEXT_PUBLIC_COOKIE_DOMAIN) {
      // Pas de session partagée possible (admin isolé, ou pas de domaine commun) : on ne garde pas une session inutile ici.
      await supabase.auth.signOut();
      redirect(appUrl(target, `/connexion?info=${CURRENT_APP === "admin" ? "admin" : "autre-espace"}`));
    }
    redirect(homePathFor(role)); // session partagée : arrivée directe dans le bon espace
  }
  if (prof && prof.status !== "active") redirect("/compte-suspendu");
  redirect(safeNext(fd.get("next"), homePathFor(role)).replace(/^https?:\/\/[^/]+/, ""));
}

export async function logout() {
  if (isConfigured()) { const supabase = await createClient(); await supabase.auth.signOut(); }
  revalidatePath("/", "layout"); redirect("/");
}

export async function forgotPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!isConfigured()) return NOT_CONFIGURED;
  const r = z.string().trim().email("E-mail invalide").safeParse(fd.get("email"));
  if (!r.success) return fail(r.error.issues[0].message);
  if (!(await rateLimit(`forgot:${await clientIp()}`, 5, 3600))) return fail(TOO_MANY);
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(r.data, { redirectTo: `${SITE_URL}/auth/callback?next=/reinitialiser` });
  // Même réponse que le compte existe ou non (pas d'énumération d'utilisateurs).
  return success("Si un compte existe pour cet e-mail, un lien de réinitialisation vient d'être envoyé.");
}

export async function resetPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  if (!isConfigured()) return NOT_CONFIGURED;
  const pw = password.safeParse(fd.get("password")); if (!pw.success) return fail(pw.error.issues[0].message);
  if (fd.get("password") !== fd.get("confirm")) return fail("Les mots de passe ne correspondent pas.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  if (error) return fail(humanError(error));
  redirect("/connexion?reset=1");
}
