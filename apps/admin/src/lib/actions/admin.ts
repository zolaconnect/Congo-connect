"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole, STAFF, type Role } from "@/lib/auth";
import { fail, humanError, success, type ActionState } from "@/lib/actions/helpers";
import { z } from "zod";

const MOD: Role[] = ["moderator", "super_admin"]; const MGR: Role[] = ["manager", "super_admin"];
const uuid = z.string().uuid();
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/** Chaque action ré-vérifie le rôle côté serveur ; la base le re-vérifie encore (RPC SECURITY DEFINER + RLS) et journalise. */
async function rpc(roles: Role[], name: string, args: Record<string, unknown>, paths: string[], ok = "Action effectuée."): Promise<ActionState> {
  await requireRole(roles, "/admin");
  const sb = await createClient();
  const { error } = await sb.rpc(name, args);
  if (error) return fail(humanError(error));
  paths.forEach((p) => revalidatePath(p)); return success(ok);
}

export async function setUserStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = uuid.safeParse(s(fd, "user_id")); const action = s(fd, "action");
  if (!user.success || !["suspend", "ban", "reactivate"].includes(action)) return fail("Requête invalide.");
  const days = Number(s(fd, "days")) || null; const rep = uuid.safeParse(s(fd, "report_id"));
  return rpc(MOD, "admin_set_user_status", { p_user: user.data, p_action: action, p_reason: s(fd, "reason"), p_report: rep.success ? rep.data : null, p_days: action === "suspend" ? days : null }, ["/admin/utilisateurs", "/admin/sanctions", "/admin"], "Statut du compte mis à jour.");
}
export async function decideAppeal(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "sanction_id")); if (!id.success) return fail("Requête invalide.");
  return rpc(MOD, "admin_decide_appeal", { p_sanction: id.data, p_accept: s(fd, "accept") === "1", p_note: s(fd, "note") }, ["/admin/sanctions"], "Décision enregistrée.");
}
export async function reviewVerification(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "request_id")); if (!id.success) return fail("Requête invalide.");
  return rpc(MOD, "admin_review_verification", { p_request: id.data, p_decision: s(fd, "decision"), p_note: s(fd, "note") }, ["/admin/verifications", `/admin/verifications/${id.data}`, "/admin"], "Décision enregistrée.");
}
export async function setTrustLevel(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "provider_id")); const lvl = s(fd, "level");
  if (!id.success || !["registered", "verified", "recommended"].includes(lvl)) return fail("Requête invalide.");
  return rpc(MOD, "admin_set_trust_level", { p_provider: id.data, p_level: lvl, p_note: s(fd, "note") }, ["/admin/utilisateurs"], "Niveau de confiance mis à jour.");
}
export async function updateReport(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "report_id")); const st = s(fd, "status");
  if (!id.success || !["in_review", "resolved", "dismissed", "open"].includes(st)) return fail("Requête invalide.");
  return rpc(MOD, "admin_update_report", { p_report: id.data, p_status: st, p_decision: s(fd, "decision"), p_note: s(fd, "note") }, ["/admin/signalements", `/admin/signalements/${id.data}`, "/admin"], "Dossier mis à jour.");
}
export async function moderateContent(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "id")); const type = s(fd, "type");
  if (!id.success || !["review", "service", "request", "provider"].includes(type)) return fail("Requête invalide.");
  return rpc(MOD, "admin_moderate_content", { p_type: type, p_id: id.data, p_hide: s(fd, "hide") === "1", p_note: s(fd, "note") }, ["/admin/avis", "/admin/moderation"], "Modération appliquée.");
}
export async function reviewPayment(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "payment_id")); if (!id.success) return fail("Requête invalide.");
  await requireRole(MGR, "/admin"); const sb = await createClient();
  const { data: pay } = await sb.from("payments").select("proof_path").eq("id", id.data).maybeSingle();
  const res = await rpc(MGR, "admin_review_payment", { p_payment: id.data, p_confirm: s(fd, "confirm") === "1", p_note: s(fd, "note") }, ["/admin/abonnements", "/admin"], "Paiement traité.");
  // La capture n'est conservée que le temps de la vérification.
  if (res?.ok && pay?.proof_path) await sb.storage.from("private-documents").remove([pay.proof_path]);
  return res;
}
export async function updatePlan(_: ActionState, fd: FormData): Promise<ActionState> {
  const price = Number(s(fd, "price")); if (!Number.isInteger(price) || price < 0) return fail("Prix invalide.");
  return rpc(MGR, "admin_update_plan", { p_code: s(fd, "code"), p_name: s(fd, "name"), p_price: price, p_active: s(fd, "active") === "1" }, ["/admin/abonnements", "/tarifs"], "Offre mise à jour.");
}
export async function setRole(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "user_id")); const role = s(fd, "role");
  if (!id.success || !["customer", "moderator", "manager", "super_admin"].includes(role)) return fail("Requête invalide.");
  return rpc(["super_admin"], "admin_set_role", { p_user: id.data, p_role: role }, ["/admin/utilisateurs"], "Rôle mis à jour.");
}
export async function setStaffByEmail(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = z.string().trim().email().safeParse(s(fd, "email")); const role = s(fd, "role");
  if (!email.success || !["customer", "moderator", "manager", "super_admin"].includes(role)) return fail("E-mail ou rôle invalide.");
  return rpc(["super_admin"], "admin_set_role_by_email", { p_email: email.data, p_role: role }, ["/admin/equipe", "/admin/utilisateurs"], role === "customer" ? "Accès retiré." : "Rôle attribué.");
}
export async function runAnomalyScan(_: ActionState): Promise<ActionState> {
  await requireRole(MOD, "/admin"); const sb = await createClient();
  const { data, error } = await sb.rpc("run_anomaly_detection"); if (error) return fail(humanError(error));
  revalidatePath("/admin/anomalies"); return success(`Analyse terminée : ${data} nouveau(x) signalement(s) automatique(s) à examiner.`);
}
export async function resolveAnomaly(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "id")); if (!id.success) return fail("Requête invalide.");
  return rpc(MOD, "admin_resolve_anomaly", { p_flag: id.data, p_status: s(fd, "status"), p_note: s(fd, "note") }, ["/admin/anomalies"]);
}

// ── Contenus gérés directement (RLS + journal d'audit automatique par triggers) ──
async function table<T>(roles: Role[], fn: (sb: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: { message?: string; code?: string } | null }>, paths: string[], ok: string): Promise<ActionState> {
  await requireRole(roles, "/admin"); const sb = await createClient(); const { error } = await fn(sb);
  if (error) return fail(humanError(error)); paths.forEach((p) => revalidatePath(p)); return success(ok);
}
const slugify = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = s(fd, "name"); if (name.length < 2) return fail("Nom requis."); const id = s(fd, "id");
  const row = { name, description: s(fd, "description"), icon: s(fd, "icon") || "briefcase", image: s(fd, "image") || null, parent_id: s(fd, "parent_id") || null, sort_order: Number(s(fd, "sort_order")) || 0, is_active: s(fd, "is_active") !== "0" };
  return table(MGR, (sb) => id ? sb.from("categories").update(row).eq("id", id) : sb.from("categories").insert({ ...row, slug: slugify(s(fd, "slug") || name) }), ["/admin/categories", "/categories", "/"], "Catégorie enregistrée.");
}
export async function deleteCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = uuid.safeParse(s(fd, "id")); if (!id.success) return fail("Requête invalide.");
  return table(MGR, (sb) => sb.from("categories").delete().eq("id", id.data), ["/admin/categories", "/categories"], "Catégorie supprimée.");
}
export async function saveFaq(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = s(fd, "id"); const row = { question: s(fd, "question"), answer: s(fd, "answer"), sort_order: Number(s(fd, "sort_order")) || 0, is_published: s(fd, "is_published") !== "0", audience: s(fd, "audience") === "pro" ? "pro" : "client" };
  if (row.question.length < 5 || row.answer.length < 5) return fail("Question et réponse requises.");
  return table(MGR, (sb) => id ? sb.from("faqs").update(row).eq("id", Number(id)) : sb.from("faqs").insert(row), ["/admin/contenus", "/faq", "/"], "FAQ enregistrée.");
}
export async function deleteFaq(_: ActionState, fd: FormData): Promise<ActionState> {
  return table(MGR, (sb) => sb.from("faqs").delete().eq("id", Number(s(fd, "id"))), ["/admin/contenus", "/faq", "/"], "Question supprimée.");
}
export async function moderateTestimonial(_: ActionState, fd: FormData): Promise<ActionState> {
  const st = s(fd, "status"); if (!["approved", "rejected"].includes(st)) return fail("Requête invalide.");
  return table(MOD, (sb) => sb.from("testimonials").update({ status: st }).eq("id", s(fd, "id")), ["/admin/contenus", "/"], st === "approved" ? "Témoignage publié." : "Témoignage refusé.");
}
export async function setMessageStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  const st = s(fd, "status"); if (!["read", "done"].includes(st)) return fail("Requête invalide.");
  return table(STAFF, (sb) => sb.from("contact_messages").update({ status: st }).eq("id", s(fd, "id")), ["/admin/contenus"], "Message mis à jour.");
}
export async function saveSetting(_: ActionState, fd: FormData): Promise<ActionState> {
  const key = s(fd, "key"); const type = s(fd, "type"); const raw = s(fd, "value");
  if ((key.startsWith("payment_link_") || key.endsWith("_url")) && raw.trim() && !/^https:\/\/[^\s]+$/i.test(raw.trim())) return fail("Le lien doit commencer par https://");
  let value: unknown = raw.trim(); if (type === "number") { value = Number(raw); if (Number.isNaN(value)) return fail("Nombre invalide."); } else if (type === "boolean") value = raw === "true";
  return table(["super_admin"], (sb) => sb.from("site_settings").upsert({ key, value }), ["/admin/parametres", "/admin/fonctionnalites", "/", "/contact"], "Enregistré.");
}
