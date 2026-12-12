import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import { getCategoryTree } from "@/lib/data";
import ConfirmButton from "@/components/ConfirmButton";
import ServiceForm from "@/components/ServiceForm";
import { deleteService, toggleService } from "@/lib/actions/provider";
import { priceRange } from "@/lib/format";
import { redirect } from "next/navigation";
export const metadata = { title: "Mes services" };
export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/");
  const sb = await createClient(); const { roots } = await getCategoryTree();
  const { data } = await sb.from("services").select("*").eq("provider_id", p.id).order("created_at", { ascending: false });
  return (
    <div className="space-y-6">
      <section className="card p-6"><h2 className="mb-4 text-lg font-bold">Ajouter un service</h2><ServiceForm categories={roots} /></section>
      <section><h2 className="mb-3 text-lg font-bold">Services publiés ({data?.length ?? 0})</h2>
        {!data?.length ? <div className="card p-8 text-center text-muted">Aucun service. Détaillez vos prestations pour apparaître dans plus de recherches.</div> : (
          <ul className="space-y-3">{data.map((x) => (
            <li key={x.id} className="card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{x.title} {!x.is_active && <span className="chip">Masqué par vous</span>} {x.moderation === "hidden" && <span className="chip !border-danger text-danger">Masqué par la modération</span>}</h3><p className="text-sm text-muted">{x.description}</p><p className="mt-1 text-sm font-semibold text-brand">{priceRange(x.price_from, x.price_to, x.price_unit)}</p></div>
              <div className="flex gap-2"><form action={toggleService}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="active" value={x.is_active ? "0" : "1"} /><button className="btn-outline btn-sm">{x.is_active ? "Masquer" : "Afficher"}</button></form>
                <form action={deleteService}><input type="hidden" name="id" value={x.id} /><ConfirmButton confirm="Supprimer définitivement ce service ?">Supprimer</ConfirmButton></form></div></div>
              <details className="mt-3"><summary className="cursor-pointer text-sm text-brand">Modifier</summary><div className="mt-3"><ServiceForm categories={roots} initial={x} /></div></details></li>))}</ul>)}</section>
    </div>
  );
}
