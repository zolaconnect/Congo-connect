import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ProviderCard from "@/components/ProviderCard";
import Link from "next/link";
import FeatureOff from "@/components/FeatureOff";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
import type { ProviderCardData } from "@/lib/data";
export const metadata = { title: "Favoris" };
export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  if (!feature(await getSiteConfig(), "feature_favorites")) return <FeatureOff title="Les favoris sont momentanément désactivés" back="/espace-client" />;
  const { data: f } = await sb.from("favorites").select("provider_id").eq("customer_id", s.userId).order("created_at", { ascending: false });
  const ids = (f ?? []).map((x) => x.provider_id);
  const { data } = ids.length ? await sb.from("provider_public").select("*").in("id", ids) : { data: [] };
  return <div><h2 className="mb-4 text-xl font-bold">Mes professionnels favoris</h2>{data?.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{(data as ProviderCardData[]).map((p) => <ProviderCard key={p.id} p={p} />)}</div> : <div className="card p-10 text-center text-muted">Aucun favori. <Link href="/recherche" className="text-brand underline">Rechercher un professionnel</Link></div>}</div>;
}
