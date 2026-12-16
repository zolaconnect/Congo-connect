import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import ConfirmButton from "@/components/ConfirmButton";
import GalleryUploader from "@/components/GalleryUploader";
import RemoteImage from "@/components/RemoteImage";
import { deletePortfolio, saveCaption } from "@/lib/actions/provider";
import { publicImageUrl } from "@/lib/supabase/env";
import { redirect } from "next/navigation";
import FeatureOff from "@/components/FeatureOff";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
export const metadata = { title: "Galerie" };
export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/");
  if (!feature(await getSiteConfig(), "feature_portfolio")) return <FeatureOff title="La galerie est momentanément désactivée" back="/espace-prestataire" />;
  const sb = await createClient();
  const [{ data: items }, { data: premium }, { data: settings }] = await Promise.all([
    sb.from("portfolio_items").select("*").eq("provider_id", p.id).order("sort_order").order("created_at"),
    sb.rpc("provider_is_premium", { p_provider: p.id }), sb.from("site_settings").select("key,value").in("key", ["portfolio_limit_free", "portfolio_limit_premium"]),
  ]);
  const cfg = Object.fromEntries((settings ?? []).map((x) => [x.key, Number(x.value)]));
  const limit = premium ? cfg.portfolio_limit_premium ?? 30 : cfg.portfolio_limit_free ?? 6;
  return (
    <div className="space-y-6"><section className="card p-6"><h2 className="text-lg font-bold">Galerie de réalisations</h2><p className="mb-4 text-sm text-muted">Sans photo de vos travaux, votre fiche affiche une illustration générique du métier clairement indiquée comme telle.</p><GalleryUploader userId={s.userId} remaining={limit - (items?.length ?? 0)} /></section>
      {items?.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((it) => (
        <li key={it.id} className="card overflow-hidden"><RemoteImage src={publicImageUrl(it.image_path)!} alt={it.caption ?? "Réalisation"} />
          <div className="space-y-2 p-3"><form action={saveCaption} className="flex gap-2"><input type="hidden" name="id" value={it.id} /><input name="caption" defaultValue={it.caption ?? ""} maxLength={200} placeholder="Légende" aria-label="Légende" className="input !py-1.5 text-xs" /><button className="btn-outline btn-sm">OK</button></form>
            <form action={deletePortfolio}><input type="hidden" name="id" value={it.id} /><ConfirmButton confirm="Supprimer cette photo ?" className="text-xs text-danger hover:underline">Supprimer</ConfirmButton></form></div></li>))}</ul>
        : <div className="card p-8 text-center text-muted">Aucune photo pour l&apos;instant.</div>}</div>
  );
}
