import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import { dateFr, fcfa, PROPOSAL_STATUS } from "@/lib/format";
import { withdrawProposal } from "@/lib/actions/provider";
import ConfirmButton from "@/components/ConfirmButton";
import { redirect } from "next/navigation";
export const metadata = { title: "Mes propositions" };
export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/"); const sb = await createClient();
  const { data } = await sb.from("proposals").select("id,price,status,created_at,request_id,service_requests(title,status)").eq("provider_id", p.id).order("created_at", { ascending: false });
  return (
    <div><h2 className="mb-4 text-xl font-bold">Mes propositions</h2>
      {!data?.length ? <div className="card p-10 text-center text-muted">Vous n&apos;avez pas encore répondu à une demande.</div> : <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Demande</th><th>Mon prix</th><th>Statut</th><th>Date</th><th></th></tr></thead><tbody>
        {data.map((x) => { const r = x.service_requests as unknown as { title: string; status: string } | null; return <tr key={x.id}><td><Link href={`/espace-prestataire/demandes/${x.request_id}`} className="font-semibold hover:text-brand">{r?.title ?? "—"}</Link></td><td>{fcfa(x.price)}</td><td><span className="chip">{PROPOSAL_STATUS[x.status]}</span></td><td>{dateFr(x.created_at)}</td><td>{x.status === "pending" && <form action={withdrawProposal}><input type="hidden" name="id" value={x.id} /><ConfirmButton confirm="Retirer cette proposition ?">Retirer</ConfirmButton></form>}</td></tr>; })}</tbody></table></div>}</div>
  );
}
