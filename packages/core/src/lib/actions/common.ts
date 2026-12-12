"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { fail, humanError, parseForm, success, type ActionState } from "./helpers";
import { contactSchema, reportSchema } from "@/lib/validators";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp } from "@/lib/rate-limit";
import { normalizePhone } from "@/lib/phone";

export async function toggleFavorite(providerId: string, slug: string) {
  const s = await requireUser(`/professionnels/${slug}`);
  const sb = await createClient();
  const { data: ex } = await sb.from("favorites").select("provider_id").eq("customer_id", s.userId).eq("provider_id", providerId).maybeSingle();
  if (ex) await sb.from("favorites").delete().eq("customer_id", s.userId).eq("provider_id", providerId);
  else await sb.from("favorites").insert({ customer_id: s.userId, provider_id: providerId });
  revalidatePath(`/professionnels/${slug}`); revalidatePath("/espace-client/favoris");
}

export async function submitReport(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireUser("/signaler");
  const p = parseForm(reportSchema, fd); if (!p.ok) return p.state;
  if (!(await rateLimit(`report:${s.userId}`, 10, 3600))) return fail(TOO_MANY);
  const evidence = p.data.evidence.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 5);
  if (evidence.some((e) => !e.startsWith(s.userId + "/"))) return fail("Pièce jointe invalide.");
  const sb = await createClient();
  const { error } = await sb.from("reports").insert({ reporter_id: s.userId, target_type: p.data.target_type, target_id: p.data.target_id, reason: p.data.reason, details: p.data.details, evidence_paths: evidence });
  if (error) return fail(humanError(error));
  revalidatePath("/espace-client/signalements");
  return success("Signalement envoyé. Un modérateur va l'examiner ; vous serez notifié de la décision.");
}

export async function sendContactMessage(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = parseForm(contactSchema, fd); if (!p.ok) return p.state;
  if (p.data.website) return success("Message envoyé.");                         // honeypot anti-spam
  if (!(await rateLimit(`contact:${await clientIp()}`, 5, 3600))) return fail(TOO_MANY);
  const admin = createAdminClient();
  if (!admin) return fail("Le formulaire de contact n'est pas encore activé (clé serveur manquante).");
  const { error } = await admin.from("contact_messages").insert({ name: p.data.name, email: p.data.email, subject: p.data.subject, message: p.data.message });
  if (error) return fail(humanError(error));
  return success("Message envoyé. Nous vous répondrons par e-mail.");
}

export async function markNotificationsRead(_fd?: FormData) {
  const s = await requireUser();
  const sb = await createClient();
  await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", s.userId).is("read_at", null);
  revalidatePath("/", "layout");
}
export async function deleteNotification(fd: FormData) {
  const s = await requireUser(); const id = String(fd.get("id") ?? "");
  const sb = await createClient(); await sb.from("notifications").delete().eq("id", id).eq("user_id", s.userId);
  revalidatePath("/", "layout");
}
export async function setLocale(fd: FormData) {
  const { cookies } = await import("next/headers");
  const v = fd.get("locale") === "en" ? "en" : "fr";
  (await cookies()).set("cc_locale", v, { path: "/", maxAge: 31536000, sameSite: "lax" });
  redirect("/");
}

export async function appeal(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("/compte-suspendu").catch(() => null);
  const sb = await createClient();
  const { error } = await sb.rpc("submit_appeal", { p_sanction: String(fd.get("sanction_id")), p_message: String(fd.get("message") ?? "") });
  if (error) return fail(humanError(error));
  revalidatePath("/compte-suspendu");
  return success("Contestation envoyée. Elle sera examinée par un modérateur.");
}

export async function sendPhoneOtp(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireUser();
  const phone = normalizePhone(String(fd.get("phone") ?? "")); if (!phone) return fail("Numéro invalide (ex. 06 123 4567 ou +242…).");
  if (!(await rateLimit(`otp:${s.userId}`, 4, 3600))) return fail(TOO_MANY);
  const sb = await createClient();
  const { error } = await sb.auth.updateUser({ phone });
  if (error) return fail(/sms|provider|twilio/i.test(error.message) ? "L'envoi de SMS n'est pas encore configuré sur ce site (fournisseur SMS requis)." : humanError(error));
  return success("Code envoyé par SMS. Saisissez-le ci-dessous.");
}
export async function verifyPhoneOtp(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireUser();
  const phone = normalizePhone(String(fd.get("phone") ?? "")); const token = String(fd.get("token") ?? "").trim();
  if (!phone || !/^\d{4,8}$/.test(token)) return fail("Numéro ou code invalide.");
  if (!(await rateLimit(`otpv:${s.userId}`, 8, 3600))) return fail(TOO_MANY);
  const sb = await createClient();
  const { error } = await sb.auth.verifyOtp({ phone, token, type: "phone_change" });
  if (error) return fail("Code incorrect ou expiré.");
  revalidatePath("/", "layout");
  return success("Téléphone vérifié ✔");
}

