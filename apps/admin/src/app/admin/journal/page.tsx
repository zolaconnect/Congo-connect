import { requireRole, STAFF } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Journal d'audit" };
export default async function Page() {
  await requireRole(STAFF, "/admin/journal"); const sb = await createClient();
  const { data } = await sb.from("admin_logs").select("id,action,entity_type,entity_id,details,created_at,profiles!admin_logs_actor_id_fkey(full_name,role)").order("created_at", { ascending: false }).limit(200);
  return (
    <div><h2 className="mb-1 text-xl font-bold">Journal d&apos;audit</h2><p className="mb-4 text-sm text-muted">Journal en ajout seul : aucune modification ni suppression possible depuis l&apos;application. 200 dernières entrées.</p>
      <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Date</th><th>Auteur</th><th>Action</th><th>Objet</th><th>Détails</th></tr></thead><tbody>{data?.map((l) => { const a = l.profiles as unknown as { full_name: string; role: string } | null; return <tr key={l.id}><td className="whitespace-nowrap">{dateFr(l.created_at, true)}</td><td>{a ? `${a.full_name} (${a.role})` : "système"}</td><td className="font-mono text-xs">{l.action}</td><td className="text-xs">{l.entity_type} {l.entity_id?.slice(0, 8)}</td><td className="max-w-md truncate font-mono text-xs" title={JSON.stringify(l.details)}>{JSON.stringify(l.details)}</td></tr>; })}</tbody></table></div></div>
  );
}
