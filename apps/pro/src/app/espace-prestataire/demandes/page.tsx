import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr, fcfa, relativeFr } from "@/lib/format";
export const metadata = { title: "Demandes reçues" };
export default async function Page() {
  await requireRole(["provider"]); const sb = await createClient();
  // La RLS ne renvoie que les demandes correspondant à ma catégorie, ou adressées directement à moi.
  const { data } = await sb.from("service_requests").select("id,title,description,budget_min,budget_max,desired_date,created_at,status,target_provider_id,quartier,customer_display_name,categories(name),zones(name),proposals(id)").in("status", ["open", "in_progress"]).order("created_at", { ascending: false }).limit(60);
  return (
    <div><h2 className="mb-1 text-xl font-bold">Demandes reçues</h2><p className="mb-4 text-sm text-muted">Demandes de votre domaine et demandes directes. Répondez vite : le client compare plusieurs propositions.</p>
      {!data?.length ? <div className="card p-10 text-center text-muted">Aucune demande pour le moment. Vérifiez que votre profil est publié et que votre catégorie est renseignée.</div> : (
        <ul className="space-y-3">{data.map((r) => { const cat = r.categories as unknown as { name: string } | null; const z = r.zones as unknown as { name: string } | null; return (
          <li key={r.id}><Link href={`/espace-prestataire/demandes/${r.id}`} className="card block p-5 transition hover:border-brand/60"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-bold">{r.title}</h3><div className="flex gap-2">{r.target_provider_id && <span className="chip !border-accent text-accent">Demande directe</span>}<span className="chip">{cat?.name}</span></div></div>
            <p className="mt-1 line-clamp-2 text-sm text-muted">{r.description}</p><p className="mt-3 text-xs text-muted">{r.customer_display_name} · {[r.quartier, z?.name].filter(Boolean).join(", ")} · {r.budget_min || r.budget_max ? `${fcfa(r.budget_min)}–${fcfa(r.budget_max)}` : "budget libre"} · {r.desired_date ? `pour le ${dateFr(r.desired_date)}` : "date flexible"} · {relativeFr(r.created_at)}</p></Link></li>); })}</ul>)}</div>
  );
}
