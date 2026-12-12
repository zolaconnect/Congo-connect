import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { updateReport, setUserStatus, moderateContent } from "@/lib/actions/admin";
import { dateFr, REPORT_REASONS, REPORT_STATUS } from "@/lib/format";
export const metadata = { title: "Dossier de signalement" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requireRole(["moderator", "super_admin"], `/admin/signalements/${id}`); const sb = await createClient();
  const { data: r } = await sb.from("reports").select("*").eq("id", id).maybeSingle(); if (!r) notFound();
  const [{ data: ev }, { data: reporter }, { data: target }, { data: prior }] = await Promise.all([
    sb.from("report_events").select("*").eq("report_id", id).order("created_at"), sb.from("profiles").select("full_name,role").eq("id", r.reporter_id).maybeSingle(),
    r.target_user_id ? sb.from("profiles").select("id,full_name,role,status").eq("id", r.target_user_id).maybeSingle() : Promise.resolve({ data: null }),
    r.target_user_id ? sb.from("reports").select("id,reason,status,created_at").eq("target_user_id", r.target_user_id).neq("id", id).order("created_at", { ascending: false }).limit(10) : Promise.resolve({ data: [] }),
  ]);
  const files = r.evidence_paths.length ? (await sb.storage.from("private-documents").createSignedUrls(r.evidence_paths, 300)).data ?? [] : [];
  const closed = r.status === "resolved" || r.status === "dismissed";
  return (
    <div className="space-y-6">
      <section className="card p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{REPORT_REASONS[r.reason]}</h2><p className="text-sm text-muted">Cible : {r.target_type} · signalé par {reporter?.full_name} ({reporter?.role}) le {dateFr(r.created_at, true)}</p></div><span className="chip">{REPORT_STATUS[r.status]}</span></div>
        <p className="mt-4 whitespace-pre-line">{r.details}</p>
        {files.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{files.map((f, i) => f.signedUrl && <li key={i}><a href={f.signedUrl} target="_blank" rel="noopener noreferrer" className="chip">Pièce {i + 1}</a></li>)}</ul>}
        {target && <p className="mt-4 text-sm">Personne concernée : <strong>{target.full_name}</strong> ({target.role}, compte {target.status}) · {(prior?.length ?? 0)} autre(s) signalement(s) antérieur(s)</p>}
        {r.decision && <p className="mt-3 rounded-lg bg-surface2 p-3 text-sm"><strong>Décision :</strong> {r.decision}</p>}</section>
      {!closed && <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Instruction du dossier</h2><div className="grid gap-4 md:grid-cols-3">
        <AdminForm action={updateReport} hidden={{ report_id: r.id, status: "in_review" }} fields={[{ name: "note", type: "textarea", label: "Note d'instruction" }]} submit="Prendre en charge" />
        <AdminForm action={updateReport} hidden={{ report_id: r.id, status: "resolved" }} fields={[{ name: "decision", type: "textarea", label: "Décision motivée", required: true }]} submit="Clore : fondé" variant="btn-primary" confirm="Clore ce dossier comme fondé ?" />
        <AdminForm action={updateReport} hidden={{ report_id: r.id, status: "dismissed" }} fields={[{ name: "decision", type: "textarea", label: "Motif du classement", required: true }]} submit="Classer sans suite" confirm="Classer ce dossier sans suite ?" /></div></section>}
      {target && target.status === "active" && !["moderator", "manager", "super_admin"].includes(target.role) && (
        <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Sanction (liée à ce dossier)</h2><div className="grid gap-4 md:grid-cols-2">
          <AdminForm action={setUserStatus} hidden={{ user_id: target.id, action: "suspend", report_id: r.id }} fields={[{ name: "reason", type: "textarea", label: "Justification écrite", required: true }, { name: "days", type: "number", label: "Durée (jours)", min: 1 }]} submit="Suspendre le compte" confirm="Suspendre ce compte ?" />
          <AdminForm action={setUserStatus} hidden={{ user_id: target.id, action: "ban", report_id: r.id }} fields={[{ name: "reason", type: "textarea", label: "Justification du bannissement", required: true }]} submit="Bannir définitivement" variant="btn-danger" confirm="Bannir définitivement ? Contestable par le titulaire." /></div>
          {["review", "request", "service", "provider"].includes(r.target_type) && <div className="mt-4 border-t border-line pt-4"><AdminForm action={moderateContent} hidden={{ type: r.target_type, id: r.target_id, hide: "1" }} fields={[{ name: "note", label: "Motif de masquage", required: true }]} submit={`Masquer le contenu (${r.target_type})`} confirm="Masquer ce contenu ?" inline /></div>}</section>)}
      <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Historique des décisions</h2><ul className="space-y-1 text-sm">{ev?.map((e) => <li key={e.id}><span className="text-muted">{dateFr(e.created_at, true)}</span> — <strong>{e.action}</strong>{e.note && ` · ${e.note}`}</li>)}</ul>{prior?.length ? <p className="mt-4 text-sm text-muted">Dossiers antérieurs sur la même personne : {prior.map((p) => <Link key={p.id} href={`/admin/signalements/${p.id}`} className="mr-2 text-brand underline">{REPORT_REASONS[p.reason]}</Link>)}</p> : null}</section>
    </div>
  );
}
