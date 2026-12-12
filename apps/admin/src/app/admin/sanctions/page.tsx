import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { decideAppeal, setUserStatus } from "@/lib/actions/admin";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Sanctions et recours" };
export default async function Page() {
  await requireRole(["moderator", "super_admin"], "/admin/sanctions"); const sb = await createClient();
  const { data } = await sb.from("sanctions").select("*, profiles!sanctions_user_id_fkey(full_name,status)").order("created_at", { ascending: false }).limit(100);
  const order: Record<string, number> = { pending: 0, none: 1, rejected: 2, accepted: 3 };
  return (
    <div className="space-y-3"><h2 className="text-xl font-bold">Sanctions et recours</h2><p className="text-sm text-muted">Toute sanction est motivée par écrit et contestable par son titulaire.</p>
      {[...(data ?? [])].sort((a, b) => order[a.appeal_status] - order[b.appeal_status]).map((s) => { const p = s.profiles as unknown as { full_name: string; status: string };
        return <article key={s.id} className={`card p-5 ${s.appeal_status === "pending" ? "border-warn/60" : ""}`}><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{p?.full_name} — {s.kind === "ban" ? "Bannissement" : "Suspension"}</h3><span className="chip">Recours : {s.appeal_status}</span></div>
          <p className="text-sm text-muted">Le {dateFr(s.created_at, true)}{s.ends_at ? ` · jusqu'au ${dateFr(s.ends_at)}` : ""}{s.lifted_at ? ` · levée le ${dateFr(s.lifted_at)}` : ""}</p><p className="mt-2 text-sm"><strong>Motif :</strong> {s.reason}</p>
          {s.appeal_message && <p className="mt-2 rounded-lg bg-surface2 p-3 text-sm"><strong>Recours :</strong> {s.appeal_message}</p>}{s.appeal_decision_note && <p className="mt-2 text-sm"><strong>Décision :</strong> {s.appeal_decision_note}</p>}
          {s.appeal_status === "pending" && <div className="mt-3 grid gap-4 md:grid-cols-2"><AdminForm action={decideAppeal} hidden={{ sanction_id: s.id, accept: "1" }} fields={[{ name: "note", type: "textarea", label: "Motif (levée de la sanction)", required: true }]} submit="Accepter le recours et lever la sanction" variant="btn-primary" confirm="Lever la sanction ?" /><AdminForm action={decideAppeal} hidden={{ sanction_id: s.id, accept: "0" }} fields={[{ name: "note", type: "textarea", label: "Motif du rejet", required: true }]} submit="Rejeter le recours" variant="btn-danger" confirm="Rejeter ce recours ?" /></div>}
          {!s.lifted_at && s.appeal_status !== "pending" && p?.status !== "active" && <div className="mt-3"><AdminForm action={setUserStatus} hidden={{ user_id: s.user_id, action: "reactivate" }} fields={[{ name: "reason", label: "Motif", required: true }]} submit="Réactiver le compte" inline confirm="Réactiver ?" /></div>}</article>; })}
      {!data?.length && <div className="card p-8 text-center text-muted">Aucune sanction.</div>}</div>
  );
}
