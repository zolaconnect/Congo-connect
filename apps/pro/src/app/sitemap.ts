import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/supabase/env";
export default function sitemap(): MetadataRoute.Sitemap { return [{ url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 }, { url: `${SITE_URL}/inscription`, changeFrequency: "monthly", priority: 0.7 }]; }
