import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type MyProvider = {
  id: string; user_id: string; slug: string; business_name: string; headline: string; bio: string; category_id: string | null; skills: string[];
  zone_id: number | null; quartier: string | null; intervention_zone_ids: number[]; price_from: number | null; price_to: number | null; price_unit: string;
  whatsapp: string | null; availability: string; trust_level: "registered" | "verified" | "recommended"; verification_level: number; listing_status: "draft" | "published" | "hidden";
  rating_avg: number; rating_count: number; documented_count: number; view_count: number;
};
export const getMyProvider = cache(async (userId: string): Promise<MyProvider | null> => {
  const sb = await createClient();
  const { data } = await sb.from("providers").select("*").eq("user_id", userId).maybeSingle();
  return (data as MyProvider) ?? null;
});
