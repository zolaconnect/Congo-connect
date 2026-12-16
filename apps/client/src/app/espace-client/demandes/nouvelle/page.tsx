import { requireRole } from "@/lib/auth";
import { getCategoryTree, getZones } from "@/lib/data";
import { createPublicClient } from "@/lib/supabase/server";
import RequestForm from "@/components/RequestForm";
import SetupNotice from "@/components/SetupNotice";
import FeatureOff from "@/components/FeatureOff";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
export const metadata = { title: "Nouvelle demande" };
export default async function Page({ searchParams }: { searchParams: Promise<{ categorie?: string; pro?: string }> }) {
  const sp = await searchParams; const s = await requireRole(["customer"], "/espace-client/demandes/nouvelle");
  if (!feature(await getSiteConfig(), "feature_requests")) return <FeatureOff title="Les demandes de service sont momentanément désactivées" back="/espace-client" />;
  const [{ roots, fromDb }, zones] = await Promise.all([getCategoryTree(), getZones()]);
  let target: { id: string; name: string } | undefined;
  if (sp.pro) { const { data } = await createPublicClient().from("provider_public").select("id,business_name").eq("slug", sp.pro).maybeSingle(); if (data) target = { id: data.id, name: data.business_name }; }
  return (
    <div className="max-w-3xl"><h2 className="mb-1 text-xl font-bold">Publier une demande</h2><p className="mb-5 text-sm text-muted">Les professionnels concernés seront notifiés et pourront vous proposer leurs services. Vous comparez et choisissez librement.</p>
      {!fromDb ? <SetupNotice inline /> : <RequestForm userId={s.userId} categories={roots} zones={zones} defaultCategory={sp.categorie} target={target} />}</div>
  );
}
