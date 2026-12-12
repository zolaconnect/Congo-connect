"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole, requireUser } from "@/lib/auth";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { fail, humanError, parseForm, success, type ActionState } from "@/lib/actions/helpers";
import { profileSchema, requestSchema, reviewSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/phone";
import { z } from "zod";

export async function updateProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireUser();
  const p = parseForm(profileSchema, fd); if (!p.ok) return p.state;
  const sb = await createClient();
  const { error } = await sb.from("profiles").update({ full_name: p.data.full_name, phone: p.data.phone ?? null, city: p.data.city }).eq("id", s.userId);
  if (error) return fail(humanError(error));
  if (s.profile.role === "customer") await sb.from("customers").upsert({ id: s.userId, quartier: p.data.quartier ?? null });
  revalidatePath("/", "layout");
  return success("Profil mis à jour." + (p.data.phone && p.data.phone !== s.profile.phone ? " Votre nouveau numéro doit être revérifié par code SMS." : ""));
}

export async function createRequest(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireRole(["customer"], "/espace-client/demandes/nouvelle");
  const p = parseForm(requestSchema, fd); if (!p.ok) return p.state;
  if (!(await rateLimit(`req:${s.userId}`, 8, 3600))) return fail(TOO_MANY);
  const photos = p.data.photos.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 4);
  if (photos.some((x) => !x.startsWith(s.userId + "/"))) return fail("Photo invalide.");
  const sb = await createClient();
  const { data, error } = await sb.from("service_requests").insert({
    customer_id: s.userId, title: p.data.title, description: p.data.description, category_id: p.data.category_id, zone_id: p.data.zone_id,
    quartier: p.data.quartier ?? null, budget_min: p.data.budget_min ?? null, budget_max: p.data.budget_max ?? null,
    desired_date: p.data.desired_date ?? null, photos, target_provider_id: p.data.target_provider_id ?? null,
  }).select("id").single();
  if (error) return fail(humanError(error));
  if (p.data.target_provider_id) await sb.from("contact_events").insert({ customer_id: s.userId, provider_id: p.data.target_provider_id, channel: "request" });
  revalidatePath("/espace-client/demandes");
  redirect(`/espace-client/demandes/${data.id}?cree=1`);
}

const idSchema = z.object({ id: z.string().uuid() });
async function rpcOnRequest(fn: "accept_proposal" | "complete_request" | "cancel_request", arg: string, requestId: string): Promise<ActionState> {
  const sb = await createClient();
  const { error } = await sb.rpc(fn, fn === "accept_proposal" ? { p_proposal: arg } : { p_request: arg });
  if (error) return fail(humanError(error));
  revalidatePath(`/espace-client/demandes/${requestId}`); revalidatePath("/espace-client/demandes");
  return success("Fait.");
}
export async function acceptProposal(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(["customer"]); const p = parseForm(idSchema.extend({ request_id: z.string().uuid() }), fd); if (!p.ok) return p.state;
  return rpcOnRequest("accept_proposal", p.data.id, p.data.request_id);
}
export async function completeRequest(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(["customer"]); const p = parseForm(idSchema, fd); if (!p.ok) return p.state; return rpcOnRequest("complete_request", p.data.id, p.data.id);
}
export async function cancelRequest(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole(["customer"]); const p = parseForm(idSchema, fd); if (!p.ok) return p.state; return rpcOnRequest("cancel_request", p.data.id, p.data.id);
}

export async function submitReview(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireRole(["customer"]);
  const p = parseForm(reviewSchema, fd); if (!p.ok) return p.state;
  if (!(await rateLimit(`review:${s.userId}`, 10, 3600))) return fail(TOO_MANY);
  const sb = await createClient();
  const { error } = await sb.from("reviews").insert({ provider_id: p.data.provider_id, reviewer_id: s.userId, request_id: p.data.request_id, rating: p.data.rating, comment: p.data.comment });
  if (error) return fail(/row-level security/i.test(error.message) ? "Vous ne pouvez évaluer que le prestataire d'une demande terminée." : humanError(error));
  revalidatePath(`/espace-client/demandes/${p.data.request_id}`);
  return success("Merci ! Votre avis est publié.");
}

export async function submitTestimonial(_: ActionState, fd: FormData): Promise<ActionState> {
  const s = await requireUser();
  const body = String(fd.get("body") ?? "").trim();
  if (body.length < 20 || body.length > 600) return fail("Votre témoignage doit faire entre 20 et 600 caractères.");
  const parts = s.profile.full_name.trim().split(/\s+/);
  const display = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0] || "Utilisateur";
  const sb = await createClient();
  const { error } = await sb.from("testimonials").upsert({ author_id: s.userId, display_name: display, body, status: "pending" }, { onConflict: "author_id" });
  if (error) return fail(/row-level security/i.test(error.message) ? "Un témoignage n'est possible qu'après une prestation terminée sur la plateforme." : humanError(error));
  return success("Merci ! Votre témoignage sera publié après validation par notre équipe.");
}

