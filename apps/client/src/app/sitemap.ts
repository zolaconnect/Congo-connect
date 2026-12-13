import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/supabase/env";
import { getCategoryTree, subscriptionsEnabled } from "@/lib/data";
import { createPublicClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/env";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const subs = await subscriptionsEnabled();
  const staticPaths = ["", "/categories", "/recherche", "/comment-ca-marche", ...(subs ? ["/tarifs"] : []), "/securite", "/faq", "/contact", "/mentions-legales", "/conditions", "/confidentialite", "/inscription", "/connexion"];
  const { flat } = await getCategoryTree();
  let pros: { slug: string; created_at: string }[] = [];
  if (isConfigured()) { try { const { data } = await createPublicClient().from("provider_public").select("slug,created_at").limit(5000); pros = data ?? []; } catch {} }
  return [
    ...staticPaths.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...flat.map((c) => ({ url: `${SITE_URL}/categories/${c.slug}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 })),
    ...pros.map((p) => ({ url: `${SITE_URL}/professionnels/${p.slug}`, lastModified: new Date(p.created_at), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
