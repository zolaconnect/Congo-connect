import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Vérifications" };
export default async function Page() {
  await requireRole(["moderator", "super_admin"], "/admin/verifications"); const sb = await createClient();
  const { data } = await sb.from("verification_requests").select("id,status,created_at,providers(business_name),profiles!verification_requests_user_id_fkey(full_name,phone_verified_at)").order("created_at", { ascending: true }).limit(100);
  const order = { pending: 0, needs_info: 1, rejected: 2, approved: 3 } as Record<string, number>;
  return (
    <div><h2 className="mb-4 text-xl font-bold">Demandes de vérification</h2><div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Prestataire</th><th>Téléphone OTP</th><th>Statut</th><th>Soumise le</th><th></th></tr></thead><tbody>
      {[...(data ?? [])].sort((a, b) => order[a.status] - order[b.status]).map((v) => { const p = v.providers as unknown as { business_name: string }; const pr = v.profiles as unknown as { full_name: string; phone_verified_at: string | null }; return <tr key={v.id}><td className="font-semibold">{p?.business_name}<div className="text-xs font-normal text-muted">{pr?.full_name}</div></td><td>{pr?.phone_verified_at ? "✔ vérifié" : "✘ non vérifié"}</td><td><span className="chip">{v.status}</span></td><td>{dateFr(v.created_at, true)}</td><td><Link href={`/admin/verifications/${v.id}`} className="btn-outline btn-sm">Examiner</Link></td></tr>; })}
      {!data?.length && <tr><td colSpan={5} className="py-8 text-center text-muted">Aucune demande.</td></tr>}</tbody></table></div></div>
  );
}
