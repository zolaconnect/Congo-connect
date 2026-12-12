import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { resolveAnomaly, runAnomalyScan } from "@/lib/actions/admin";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Anomalies" };
export default async function Page() {
  await requireRole(["moderator", "super_admin"], "/admin/anomalies"); const sb = await createClient();
  const { data } = await sb.from("anomaly_flags").select("*").order("created_at", { ascending: false }).limit(80);
  return (
    <div className="space-y-4"><div className="card p-5"><h2 className="font-bold">Détection d&apos;anomalies</h2><p className="mb-3 text-sm text-muted">Règles transparentes (pics d&apos;avis, notes uniformes, comptes à signalements multiples…). Un signalement automatique est un indice à examiner, jamais une sanction.</p><AdminForm action={runAnomalyScan} submit="Lancer l'analyse maintenant" variant="btn-primary" /></div>
      {data?.map((a) => <article key={a.id} className="card p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{a.kind} <span className="text-sm font-normal text-muted">· {a.subject_type} {a.subject_id.slice(0, 8)}</span></p><span className="chip">{a.status}</span></div><pre className="mt-2 overflow-x-auto rounded-lg bg-surface2 p-2 text-xs">{JSON.stringify(a.details, null, 1)}</pre><p className="mt-1 text-xs text-muted">{dateFr(a.created_at, true)}</p>
        {a.status === "open" && <div className="mt-2 flex flex-wrap gap-3"><AdminForm action={resolveAnomaly} hidden={{ id: a.id, status: "actioned" }} fields={[{ name: "note", placeholder: "Mesure prise" }]} submit="Traité" inline variant="btn-primary" /><AdminForm action={resolveAnomaly} hidden={{ id: a.id, status: "dismissed" }} fields={[{ name: "note", placeholder: "Pourquoi sans suite" }]} submit="Écarter" inline /></div>}</article>)}
      {!data?.length && <div className="card p-8 text-center text-muted">Aucune anomalie.</div>}</div>
  );
}
