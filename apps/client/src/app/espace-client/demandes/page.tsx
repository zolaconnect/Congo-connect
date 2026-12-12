import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr, REQUEST_STATUS } from "@/lib/format";
export const metadata = { title: "Mes demandes" };
const tone: Record<string, string> = { open: "text-brand", in_progress: "text-warn", completed: "text-ok", cancelled: "text-muted" };
export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  const { data } = await sb.from("service_requests").select("id,title,status,created_at,categories(name),proposals(id,status)").eq("customer_id", s.userId).order("created_at", { ascending: false });
  return (
    <div><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Historique des demandes</h2><Link href="/espace-client/demandes/nouvelle" className="btn-primary btn-sm"><Plus className="h-4 w-4" />Nouvelle demande</Link></div>
      {!data?.length ? <div className="card p-10 text-center text-muted">Aucune demande pour le moment.</div> : (
        <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Demande</th><th>Catégorie</th><th>Statut</th><th>Propositions</th><th>Date</th></tr></thead><tbody>
          {data.map((r) => { const cat = r.categories as unknown as { name: string } | null; const n = (r.proposals as { status: string }[]).filter((p) => p.status === "pending" || p.status === "accepted").length; return (
            <tr key={r.id}><td><Link href={`/espace-client/demandes/${r.id}`} className="font-semibold hover:text-brand">{r.title}</Link></td><td>{cat?.name}</td><td className={`font-semibold ${tone[r.status]}`}>{REQUEST_STATUS[r.status]}</td><td>{n}</td><td>{dateFr(r.created_at)}</td></tr>); })}</tbody></table></div>)}
    </div>
  );
}
