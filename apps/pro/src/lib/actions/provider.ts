"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { fail, humanError, parseForm, success, type ActionState } from "@/lib/actions/helpers";
import { proposalSchema, providerSchema, serviceSchema } from "@/lib/validators";
import { publicImageUrl } from "@/lib/supabase/env";
import { z } from "zod";

async function ctx() {
  const s = await requireRole(["provider"], "/espace-prestataire");
  const p = await getMyProvider(s.userId);
  if (!p) throw new Error("Profil prestataire introuvable");
  return { s, p, sb: await createClient() };
}

export async function saveProviderProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const { p: prov, sb } = await ctx();
  const parsed = parseForm(providerSchema, fd); if (!parsed.ok) return parsed.state;
  const d = parsed.data;
  const zones = fd.getAll("intervention").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 15);
  const skills = d.skills.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20);
  const { error } = await sb.from("providers").update({
    business_name: d.business_name, headline: d.headline ?? "", bio: d.bio, category_id: d.category_id, zone_id: d.zone_id, quartier: d.quartier ?? null,
    intervention_zone_ids: zones, skills, price_from: d.price_from ?? null, price_to: d.price_to ?? null, price_unit: d.price_unit,
    whatsapp: d.whatsapp ?? null, availability: d.availability,
  }).eq("id", prov.id);
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire", "layout"); revalidatePath(`/professionnels/${prov.slug}`);
  return success("Profil enregistré.");
}

export async function setListing(_: ActionState, fd: FormData): Promise<ActionState> {
  const { p, sb } = await ctx();
  const publish = fd.get("publish") === "1";
  const { error } = await sb.from("providers").update({ listing_status: publish ? "published" : "draft" }).eq("id", p.id);
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire", "layout"); revalidatePath(`/professionnels/${p.slug}`); revalidatePath("/");
  return success(publish ? "Profil publié : il est désormais visible dans la recherche." : "Profil dépublié.");
}

export async function setAvatar(path: string): Promise<ActionState> {
  const { s, sb } = await ctx();
  if (!path.startsWith(`${s.userId}/`)) return fail("Chemin invalide.");
  const { error } = await sb.from("profiles").update({ avatar_url: publicImageUrl(path) }).eq("id", s.userId);
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire", "layout"); return success("Photo mise à jour.");
}

export async function saveService(_: ActionState, fd: FormData): Promise<ActionState> {
  const { p, sb } = await ctx();
  const parsed = parseForm(serviceSchema, fd); if (!parsed.ok) return parsed.state;
  const d = parsed.data; const id = String(fd.get("id") ?? "");
  const row = { title: d.title, description: d.description ?? "", category_id: d.category_id ?? null, price_from: d.price_from ?? null, price_to: d.price_to ?? null, price_unit: d.price_unit };
  const { error } = id ? await sb.from("services").update(row).eq("id", id).eq("provider_id", p.id) : await sb.from("services").insert({ ...row, provider_id: p.id });
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire/services"); revalidatePath(`/professionnels/${p.slug}`);
  return success(id ? "Service mis à jour." : "Service ajouté.");
}
export async function toggleService(fd: FormData) {
  const { p, sb } = await ctx(); const id = String(fd.get("id")); const active = fd.get("active") === "1";
  await sb.from("services").update({ is_active: active }).eq("id", id).eq("provider_id", p.id);
  revalidatePath("/espace-prestataire/services"); revalidatePath(`/professionnels/${p.slug}`);
}
export async function deleteService(fd: FormData) {
  const { p, sb } = await ctx(); await sb.from("services").delete().eq("id", String(fd.get("id"))).eq("provider_id", p.id);
  revalidatePath("/espace-prestataire/services"); revalidatePath(`/professionnels/${p.slug}`);
}

export async function addPortfolio(paths: string[]): Promise<ActionState> {
  const { s, p, sb } = await ctx();
  if (paths.some((x) => !x.startsWith(`${s.userId}/`))) return fail("Chemin invalide.");
  for (const path of paths) {
    const { error } = await sb.from("portfolio_items").insert({ provider_id: p.id, image_path: path });
    if (error) { await sb.storage.from("public-images").remove([path]); return fail(humanError(error)); }
  }
  revalidatePath("/espace-prestataire/galerie"); revalidatePath(`/professionnels/${p.slug}`);
  return success("Photos ajoutées.");
}
export async function deletePortfolio(fd: FormData) {
  const { p, sb } = await ctx(); const id = String(fd.get("id"));
  const { data } = await sb.from("portfolio_items").select("image_path").eq("id", id).eq("provider_id", p.id).maybeSingle();
  if (data) { await sb.from("portfolio_items").delete().eq("id", id); await sb.storage.from("public-images").remove([data.image_path]); }
  revalidatePath("/espace-prestataire/galerie"); revalidatePath(`/professionnels/${p.slug}`);
}
export async function saveCaption(fd: FormData) {
  const { p, sb } = await ctx(); const caption = String(fd.get("caption") ?? "").slice(0, 200);
  await sb.from("portfolio_items").update({ caption: caption || null }).eq("id", String(fd.get("id"))).eq("provider_id", p.id);
  revalidatePath("/espace-prestataire/galerie");
}

export async function submitProposal(_: ActionState, fd: FormData): Promise<ActionState> {
  const { s, p, sb } = await ctx();
  const parsed = parseForm(proposalSchema, fd); if (!parsed.ok) return parsed.state;
  if (!(await rateLimit(`prop:${s.userId}`, 30, 3600))) return fail(TOO_MANY);
  if (p.listing_status !== "published") return fail("Publiez votre profil avant de répondre à une demande.");
  const d = parsed.data;
  const { error } = await sb.from("proposals").insert({ request_id: d.request_id, provider_id: p.id, message: d.message, price: d.price, estimated_days: d.estimated_days ?? null });
  if (error) return fail(/duplicate/i.test(error.message) ? "Vous avez déjà répondu à cette demande." : /row-level security/i.test(error.message) ? "Cette demande n'est plus ouverte ou ne correspond pas à votre profil." : humanError(error));
  revalidatePath(`/espace-prestataire/demandes/${d.request_id}`); revalidatePath("/espace-prestataire/propositions");
  return success("Proposition envoyée au client.");
}
export async function withdrawProposal(fd: FormData) {
  const { p, sb } = await ctx(); await sb.from("proposals").update({ status: "withdrawn" }).eq("id", String(fd.get("id"))).eq("provider_id", p.id);
  revalidatePath("/espace-prestataire/propositions");
}

// ── Vérification d'identité ──
export async function startVerification(_: ActionState, fd: FormData): Promise<ActionState> {
  const { s, p, sb } = await ctx();
  const note = String(fd.get("note") ?? "").slice(0, 1000);
  const { error } = await sb.from("verification_requests").insert({ user_id: s.userId, provider_id: p.id, user_note: note || null });
  if (error) return fail(/duplicate|unique/i.test(error.message) ? "Une demande est déjà en cours." : humanError(error));
  revalidatePath("/espace-prestataire/verification"); return success("Demande créée. Ajoutez maintenant vos documents.");
}
export async function addVerificationDocs(requestId: string, docType: string, metas: { path: string; size: number; type: string }[]): Promise<ActionState> {
  const { s, sb } = await ctx();
  if (!z.string().uuid().safeParse(requestId).success || !["id_card", "passport", "driver_license", "nui", "business_register", "business_proof", "other", "selfie"].includes(docType)) return fail("Requête invalide.");
  for (const m of metas) {
    if (!m.path.startsWith(`${s.userId}/`)) return fail("Chemin invalide.");
    const { error } = await sb.from("verification_documents").insert({ verification_request_id: requestId, user_id: s.userId, doc_type: docType, storage_path: m.path, mime_type: m.type, size_bytes: Math.max(1, Math.min(m.size, 8388608)) });
    if (error) { await sb.storage.from("private-documents").remove([m.path]); return fail(humanError(error)); }
  }
  revalidatePath("/espace-prestataire/verification"); return success("Document ajouté de façon sécurisée.");
}
export async function deleteVerificationDoc(fd: FormData) {
  const { sb } = await ctx(); const id = String(fd.get("id"));
  const { data } = await sb.from("verification_documents").select("storage_path").eq("id", id).maybeSingle();
  if (data) { await sb.from("verification_documents").delete().eq("id", id); await sb.storage.from("private-documents").remove([data.storage_path]); }
  revalidatePath("/espace-prestataire/verification");
}
export async function resubmitVerification(fd: FormData) {
  const { sb } = await ctx(); await sb.rpc("resubmit_verification", { p_request: String(fd.get("id")) });
  revalidatePath("/espace-prestataire/verification");
}

// ── Abonnement / promotion (paiement enregistré manuellement, confirmé par l'équipe) ──
export async function requestSubscription(_: ActionState, fd: FormData): Promise<ActionState> {
  const { sb } = await ctx();
  const { error } = await sb.rpc("provider_request_subscription", { p_reference: String(fd.get("reference") ?? ""), p_proof: String(fd.get("proof") ?? "") });
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire/abonnement"); return success("Demande envoyée. Votre offre sera activée après vérification de votre paiement.");
}
export async function requestPromotion(_: ActionState, fd: FormData): Promise<ActionState> {
  const { sb } = await ctx();
  const weeks = Number(fd.get("weeks")); const cat = String(fd.get("category_id") ?? ""); const svc = String(fd.get("service_id") ?? "");
  if (!z.string().uuid().safeParse(cat).success) return fail("Choisissez une catégorie.");
  const { error } = await sb.rpc("provider_request_promotion", { p_category: cat, p_service: svc || null, p_weeks: weeks, p_reference: String(fd.get("reference") ?? ""), p_proof: String(fd.get("proof") ?? "") });
  if (error) return fail(humanError(error));
  revalidatePath("/espace-prestataire/abonnement"); return success("Demande de promotion enregistrée, en attente de confirmation du paiement.");
}
