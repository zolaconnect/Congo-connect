import { BadgeCheck, Check, Lock } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import TrustBadge from "@/components/TrustBadge";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import VerificationUploader from "@/components/VerificationUploader";
import ConfirmButton from "@/components/ConfirmButton";
import { deleteVerificationDoc, resubmitVerification, startVerification } from "@/lib/actions/provider";
import { dateFr, DOC_LABELS, VERIF_LEVELS } from "@/lib/format";
import { redirect } from "next/navigation";

export const metadata = { title: "Vérification" };
const ST: Record<string, string> = { pending: "En attente d'examen", needs_info: "Informations complémentaires demandées", approved: "Approuvée", rejected: "Refusée" };

export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/"); const sb = await createClient();
  const { data: reqs } = await sb.from("verification_requests").select("*").eq("provider_id", p.id).order("created_at", { ascending: false });
  const open = reqs?.find((r) => r.status === "pending" || r.status === "needs_info");
  const { data: docs } = open ? await sb.from("verification_documents").select("id,doc_type,created_at").eq("verification_request_id", open.id) : { data: [] };
  const { data: hist } = reqs?.length ? await sb.from("verification_history").select("*").in("verification_request_id", reqs.map((r) => r.id)).order("created_at", { ascending: false }) : { data: [] };
  const done = p.verification_level ?? 0; const next = done + 1;
  const lastRejected = !open && reqs?.[0]?.status === "rejected" && reqs[0].level === next ? reqs[0] : null;

  return (
    <div className="space-y-6">
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Ma vérification</h2><TrustBadge level={p.trust_level} verificationLevel={done} /></div>
        <p className="mt-2 text-sm text-muted">Trois niveaux, examinés manuellement par notre équipe, dans l&apos;ordre. Le badge ne peut jamais être acheté.</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((n) => {
            const state = n <= done ? "done" : n === next ? "current" : "locked";
            return (
              <li key={n} className={`rounded-xl border p-4 ${state === "current" ? "border-ink" : "border-line"} ${state === "locked" ? "opacity-60" : ""}`}>
                <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Niveau {n}</p>{state === "done" && <Check className="h-4 w-4 text-ok" aria-label="Validé" />}</div>
                <p className="mt-1 font-bold">{VERIF_LEVELS[n].label}</p>
                <p className="mt-1 text-sm text-muted">{VERIF_LEVELS[n].doc}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card p-6">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-bold">{done >= 3 ? "Vérification complète" : `Niveau ${open?.level ?? next} · ${VERIF_LEVELS[open?.level ?? next].label}`}<Lock className="h-4 w-4 text-muted" /></h2>
        <p className="mb-4 text-sm text-muted">Vos documents sont stockés dans un espace <strong>privé</strong>, vus uniquement par les modérateurs habilités (chaque consultation est journalisée), jamais affichés publiquement.</p>
        {done >= 3 && !open ? <p className="flex items-center gap-2 text-ok"><BadgeCheck className="h-5 w-5" />Les trois niveaux sont validés.</p>
          : !open ? (
            <ActionForm action={startVerification} className="space-y-3">
              {lastRejected && <p className="rounded-lg bg-surface2 p-3 text-sm">Votre dernière demande a été refusée{lastRejected.reviewer_note ? ` : ${lastRejected.reviewer_note}` : "."} Vous pouvez en déposer une nouvelle.</p>}
              <label className="label" htmlFor="note">Message pour l&apos;équipe (facultatif)</label>
              <textarea id="note" name="note" maxLength={1000} rows={3} className="input" />
              <SubmitButton>Commencer le niveau {next}</SubmitButton>
            </ActionForm>
          ) : (
            <div className="space-y-4">
              <p className="text-sm"><span className="chip">{ST[open.status]}</span> {open.reviewer_note && <span className="text-muted">— {open.reviewer_note}</span>}</p>
              <VerificationUploader userId={s.userId} requestId={open.id} level={open.level} />
              {docs?.length ? <ul className="space-y-1 text-sm">{docs.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface2 px-3 py-2"><span>{DOC_LABELS[d.doc_type] ?? d.doc_type} · {dateFr(d.created_at)}</span><form action={deleteVerificationDoc}><input type="hidden" name="id" value={d.id} /><ConfirmButton confirm="Supprimer ce document ?">Supprimer</ConfirmButton></form></li>)}</ul> : <p className="text-sm text-muted">Aucun document envoyé pour l&apos;instant.</p>}
              {open.status === "needs_info" && <form action={resubmitVerification}><input type="hidden" name="id" value={open.id} /><button className="btn-primary">Renvoyer pour examen</button></form>}
              {open.status === "pending" && <p className="text-xs text-muted">Votre demande est en cours d&apos;examen. Vous serez notifié de la décision.</p>}
            </div>
          )}
      </section>

      {hist?.length ? <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Historique</h2><ul className="space-y-2 text-sm">{hist.map((h) => <li key={h.id}><span className="text-muted">{dateFr(h.created_at, true)}</span> — <strong>{h.action}</strong>{h.note && <span className="text-muted"> · {h.note}</span>}</li>)}</ul></section> : null}
    </div>
  );
}
