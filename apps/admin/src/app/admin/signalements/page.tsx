import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr, REPORT_REASONS, REPORT_STATUS } from "@/lib/format";
export const metadata = { title: "Signalements" };
export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams; await requireRole(["moderator", "super_admin"], "/admin/signalements"); const sb = await createClient();
  let q = sb.from("reports").select("id,target_type,reason,status,created_at,target_user_id").order("created_at", { ascending: false }).limit(100); if (sp.s) q = q.eq("status", sp.s);
  const { data } = await q;
  return (
    <div><div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="mr-3 text-xl font-bold">Dossiers de signalement</h2>{[["", "Tous"], ["open", "Ouverts"], ["in_review", "En examen"], ["resolved", "Résolus"], ["dismissed", "Classés"]].map(([k, l]) => <Link key={k} href={k ? `?s=${k}` : "?"} className={`chip ${sp.s === k || (!sp.s && !k) ? "!bg-brand !text-brandink" : ""}`}>{l}</Link>)}</div>
      <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Motif</th><th>Cible</th><th>Statut</th><th>Date</th><th></th></tr></thead><tbody>{data?.map((r) => <tr key={r.id}><td className="font-semibold">{REPORT_REASONS[r.reason]}</td><td>{r.target_type}</td><td><span className="chip">{REPORT_STATUS[r.status]}</span></td><td>{dateFr(r.created_at, true)}</td><td><Link href={`/admin/signalements/${r.id}`} className="btn-outline btn-sm">Ouvrir</Link></td></tr>)}{!data?.length && <tr><td colSpan={5} className="py-8 text-center text-muted">Aucun dossier.</td></tr>}</tbody></table></div></div>
  );
}
