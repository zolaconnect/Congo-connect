import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr, REPORT_REASONS, REPORT_STATUS } from "@/lib/format";
export const metadata = { title: "Mes signalements" };
export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  const { data } = await sb.from("reports").select("id,target_type,reason,status,created_at,resolved_at").eq("reporter_id", s.userId).order("created_at", { ascending: false });
  return (
    <div><h2 className="mb-4 text-xl font-bold">Mes signalements</h2>
      {!data?.length ? <div className="card p-10 text-center text-muted">Vous n&apos;avez effectué aucun signalement.</div> : <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Motif</th><th>Cible</th><th>Statut</th><th>Envoyé le</th></tr></thead><tbody>{data.map((r) => <tr key={r.id}><td className="font-semibold">{REPORT_REASONS[r.reason]}</td><td>{r.target_type}</td><td>{REPORT_STATUS[r.status]}</td><td>{dateFr(r.created_at)}</td></tr>)}</tbody></table></div>}
      <p className="mt-4 text-sm text-muted">Pour des raisons de confidentialité, le détail des sanctions éventuelles n&apos;est pas communiqué ; vous êtes notifié lorsque le dossier est traité.</p></div>
  );
}
