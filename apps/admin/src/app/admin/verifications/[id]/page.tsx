import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { reviewVerification } from "@/lib/actions/admin";
import { dateFr, VERIF_LEVELS, DOC_LABELS } from "@/lib/format";
export const metadata = { title: "Examen de vérification" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requireRole(["moderator", "super_admin"], `/admin/verifications/${id}`); const sb = await createClient();
  const { data: v } = await sb.from("verification_requests").select("*, providers(business_name,slug), profiles!verification_requests_user_id_fkey(full_name,phone,phone_verified_at)").eq("id", id).maybeSingle(); if (!v) notFound();
  const [{ data: docs }, { data: hist }] = await Promise.all([sb.from("verification_documents").select("*").eq("verification_request_id", id), sb.from("verification_history").select("*").eq("verification_request_id", id).order("created_at")]);
  // URLs signées valables 2 minutes ; CHAQUE consultation est inscrite au journal d'audit.
  const files = await Promise.all((docs ?? []).map(async (d) => { const { data } = await sb.storage.from("private-documents").createSignedUrl(d.storage_path, 120); await sb.rpc("admin_log_document_access", { p_document: d.id }); return { ...d, url: data?.signedUrl }; }));
  const p = v.providers as unknown as { business_name: string; slug: string }; const pr = v.profiles as unknown as { full_name: string; phone: string | null; phone_verified_at: string | null };
  const closed = v.status === "approved" || v.status === "rejected";
  return (
    <div className="space-y-6">
      <section className="card p-6"><h2 className="text-xl font-bold">{p.business_name}</h2><p className="text-sm text-muted">Titulaire : {pr.full_name} · Soumise le {dateFr(v.created_at, true)} · Niveau demandé : <strong>{v.level}/3 ({VERIF_LEVELS[v.level]?.label})</strong> · Statut : <strong>{v.status}</strong></p>
        <p className="mt-2 text-sm">Documents attendus : <strong>{VERIF_LEVELS[v.level]?.doc}</strong>. Téléphone déclaré : {pr.phone ?? "—"} (non vérifié par SMS).</p>{v.user_note && <p className="mt-2 rounded-lg bg-surface2 p-3 text-sm">« {v.user_note} »</p>}</section>
      <section className="card p-6"><h2 className="mb-1 text-lg font-bold">Documents (accès journalisé)</h2><p className="mb-4 text-xs text-muted">Liens temporaires de 2 minutes. Ne partagez, ne téléchargez ni ne capturez ces documents hors du cadre de la vérification.</p>
        {files.length ? <ul className="grid gap-3 sm:grid-cols-2">{files.map((d) => <li key={d.id} className="rounded-xl border border-line p-3"><p className="text-sm font-semibold">{DOC_LABELS[d.doc_type] ?? d.doc_type}</p>{d.url ? (d.mime_type === "application/pdf" ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-brand underline">Ouvrir le PDF</a> : <a href={d.url} target="_blank" rel="noopener noreferrer"><img src={d.url} alt={d.doc_type} className="mt-2 max-h-64 w-full rounded-lg object-contain bg-surface2" /></a>) : <p className="text-danger">Document inaccessible</p>}</li>)}</ul> : <p className="text-muted">Aucun document.</p>}</section>
      {!closed && <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Décision</h2><div className="grid gap-4 md:grid-cols-3">
        <AdminForm action={reviewVerification} hidden={{ request_id: v.id, decision: "approve" }} fields={[{ name: "note", type: "textarea", label: "Note (facultatif)" }]} submit={`Approuver le niveau ${v.level}`} variant="btn-primary" confirm={`Confirmer que les documents du niveau ${v.level} ont été contrôlés ?`} />
        <AdminForm action={reviewVerification} hidden={{ request_id: v.id, decision: "needs_info" }} fields={[{ name: "note", type: "textarea", label: "Que faut-il compléter ?", required: true }]} submit="Demander des compléments" />
        <AdminForm action={reviewVerification} hidden={{ request_id: v.id, decision: "reject" }} fields={[{ name: "note", type: "textarea", label: "Motif du refus (visible du prestataire)", required: true }]} submit="Refuser" variant="btn-danger" confirm="Refuser cette vérification ?" /></div></section>}
      <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Historique</h2><ul className="space-y-1 text-sm">{hist?.map((h) => <li key={h.id}><span className="text-muted">{dateFr(h.created_at, true)}</span> — <strong>{h.action}</strong>{h.note && ` · ${h.note}`}</li>)}</ul></section>
    </div>
  );
}
