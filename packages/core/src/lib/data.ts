import "server-only";
import { cache } from "react";
import { DEFAULT_CONFIG, type SiteConfig } from "./features";
import { createPublicClient, createClient } from "./supabase/server";
import { isConfigured } from "./supabase/env";
import { nestCategories, staticCategories, type Category } from "./categories";

export type ProviderCardData = {
  id: string; slug: string; business_name: string; headline: string; category_id: string | null; category_slug: string | null;
  category_name: string | null; category_image: string | null; zone_name: string | null; city: string | null; quartier: string | null;
  price_from: number | null; price_to: number | null; price_unit: string; availability: "available" | "busy" | "unavailable";
  trust_level: "registered" | "verified" | "recommended"; rating_avg: number; rating_count: number; documented_count: number;
  cover_path: string | null; avatar_url: string | null; phone_verified: boolean; is_premium: boolean; is_promoted: boolean; is_demo: boolean;
  created_at: string; rank_score?: number; total_count?: number;
};
export type Zone = { id: number; city: string; name: string; slug: string };

/** Catégories : base de données si disponible, sinon contenu statique identique. */
export async function getCategoryTree(): Promise<{ roots: Category[]; flat: Category[]; fromDb: boolean }> {
  if (isConfigured()) {
    try {
      const sb = createPublicClient();
      const [{ data: cats }, { data: stats }] = await Promise.all([
        sb.from("categories").select("id,slug,name,description,icon,image,parent_id,sort_order").eq("is_active", true).order("sort_order"),
        sb.from("category_stats").select("slug,provider_count"),
      ]);
      if (cats && cats.length) {
        const counts = new Map((stats ?? []).map((s) => [s.slug as string, Number(s.provider_count)]));
        const flat: Category[] = cats.map((c) => ({ ...c, parent_slug: null, provider_count: counts.get(c.slug) ?? 0 }) as Category);
        const roots = nestCategories(flat);
        return { roots, flat, fromDb: true };
      }
    } catch { /* repli statique */ }
  }
  const flat = staticCategories();
  return { roots: nestCategories(flat), flat, fromDb: false };
}

export async function getZones(): Promise<Zone[]> {
  if (!isConfigured()) return [];
  try {
    const { data } = await createPublicClient().from("zones").select("id,city,name,slug").eq("is_active", true).order("city").order("id");
    return (data as Zone[]) ?? [];
  } catch { return []; }
}

export type SearchParams = {
  q?: string; category?: string; zone?: number; quartier?: string; budget?: number; availability?: string;
  verified?: boolean; minRating?: number; sort?: string; page?: number; limit?: number;
};

export async function searchProviders(p: SearchParams): Promise<{ rows: ProviderCardData[]; total: number; error?: string }> {
  if (!isConfigured()) return { rows: [], total: 0, error: "not_configured" };
  const limit = p.limit ?? 12; const page = Math.max(1, p.page ?? 1);
  try {
    const { data, error } = await createPublicClient().rpc("search_providers", {
      p_q: p.q || null, p_category: p.category || null, p_zone: p.zone || null, p_quartier: p.quartier || null,
      p_budget: p.budget || null, p_availability: p.availability || null, p_verified_only: !!p.verified,
      p_min_rating: p.minRating ?? 0, p_sort: p.sort || "recommended", p_limit: limit, p_offset: (page - 1) * limit,
    });
    if (error) return { rows: [], total: 0, error: error.message };
    const rows = (data ?? []) as ProviderCardData[];
    return { rows, total: rows.length ? Number(rows[0].total_count) : 0 };
  } catch (e) { return { rows: [], total: 0, error: (e as Error).message }; }
}

export async function getProviderPage(slug: string) {
  if (!isConfigured()) return null;
  const sb = createPublicClient();
  const { data: provider } = await sb.from("provider_public").select("*").eq("slug", slug).maybeSingle();
  if (!provider) return null;
  const [{ data: services }, { data: portfolio }, { data: reviews }] = await Promise.all([
    sb.from("services").select("id,title,description,price_from,price_to,price_unit").eq("provider_id", provider.id).eq("is_active", true).eq("moderation", "visible").order("created_at"),
    sb.from("portfolio_items").select("id,image_path,caption").eq("provider_id", provider.id).order("sort_order").order("created_at"),
    sb.from("reviews_public").select("id,rating,comment,created_at,reviewer_display").eq("provider_id", provider.id).order("created_at", { ascending: false }).limit(20),
  ]);
  return { provider: provider as ProviderCardData & { bio: string; skills: string[]; intervention_zone_ids: number[]; view_count: number }, services: services ?? [], portfolio: portfolio ?? [], reviews: reviews ?? [] };
}

export async function getFaqs() {
  if (isConfigured()) {
    try {
      const { data } = await createPublicClient().from("faqs").select("id,question,answer").eq("is_published", true).order("sort_order");
      if (data?.length) return data;
    } catch { /* repli */ }
  }
  return FAQ_FALLBACK;
}
export async function getApprovedTestimonials() {
  if (!isConfigured()) return [];
  try { const { data } = await createPublicClient().from("testimonials_public").select("id,display_name,body").order("created_at", { ascending: false }).limit(6); return data ?? []; } catch { return []; }
}
export async function getPlans() {
  if (isConfigured()) {
    try { const { data } = await createPublicClient().from("plans").select("*").eq("is_active", true).order("sort_order"); if (data?.length) return data; } catch { /* repli */ }
  }
  return PLANS_FALLBACK;
}
/** Offres et abonnements : désactivés tant que l'administration ne les a pas activés. Échec = désactivé. */
export async function subscriptionsEnabled(): Promise<boolean> {
  if (!isConfigured()) return false;
  try { const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "subscriptions_enabled").maybeSingle(); return data?.value === true; } catch { return false; }
}
/** Configuration pilotée par l'administration (fonctionnalités + textes). Mise en cache le temps d'une requête ; en cas d'échec : valeurs par défaut. */
export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  if (!isConfigured()) return DEFAULT_CONFIG;
  try {
    const { data } = await createPublicClient().from("site_settings").select("key,value");
    const features = { ...DEFAULT_CONFIG.features }; const content = { ...DEFAULT_CONFIG.content };
    for (const r of data ?? []) {
      if (r.key in features) features[r.key] = r.value === true || (r.value !== false && features[r.key]);
      else if (r.key in content) content[r.key] = typeof r.value === "string" ? r.value : "";
    }
    return { features, content };
  } catch { return DEFAULT_CONFIG; }
});
export async function getPublicSettings(): Promise<Record<string, string>> {
  if (!isConfigured()) return {};
  try {
    const { data } = await createPublicClient().from("site_settings").select("key,value").in("key", ["contact_email", "support_whatsapp", "facebook_url", "instagram_url", "tiktok_url"]);
    return Object.fromEntries((data ?? []).map((r) => [r.key, typeof r.value === "string" ? r.value : ""]));
  } catch { return {}; }
}
export async function countUnread(userId: string): Promise<number> {
  try {
    const sb = await createClient();
    const { count } = await sb.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
    return count ?? 0;
  } catch { return 0; }
}

const FAQ_FALLBACK = [
  { id: 1, question: "Qu'est-ce que CONGO CONNECT ?", answer: "Une plateforme de mise en relation entre des personnes qui cherchent un service et des professionnels de proximité, à Brazzaville, avant une extension progressive." },
  { id: 2, question: "Est-ce gratuit pour les clients ?", answer: "Oui. Créer un compte, chercher un professionnel, publier une demande et le contacter est gratuit pour les clients." },
  { id: 3, question: "Comment sont vérifiés les professionnels ?", answer: "Trois niveaux existent : profil inscrit, identité vérifiée (pièce d'identité examinée manuellement) et professionnel recommandé. Le badge indique uniquement les contrôles réellement effectués : ce n'est pas une garantie absolue." },
  { id: 4, question: "Un abonnement donne-t-il le badge « vérifié » ?", answer: "Non, jamais. La vérification est indépendante de tout paiement." },
  { id: 5, question: "Comment se passent les paiements ?", answer: "Au lancement, client et prestataire conviennent directement du paiement. CONGO CONNECT ne conserve aucun fonds. Restez prudent : ne payez jamais l'intégralité à l'avance à un inconnu." },
];
const PLANS_FALLBACK = [
  { code: "free", name: "Gratuit", price_fcfa: 0, period: "none", features: ["Création de profil", "Présentation des services", "Réception des demandes", "Contact client"] },
  { code: "premium", name: "Premium", price_fcfa: 2000, period: "month", features: ["Profil mis en avant selon des critères transparents", "Galerie étendue", "Statistiques", "Outils supplémentaires", "Visibilité améliorée"] },
  { code: "promotion", name: "Promotion", price_fcfa: 500, period: "week", features: ["Mise en avant d'un service", "Promotion dans une catégorie"] },
];
