"use client";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ActionForm";
import ImageUploader from "@/components/ImageUploader";
import { submitReport } from "@/lib/actions/common";

export default function ReportForm({ userId, type, id, name, reasons }: { userId: string; type: string; id: string; name?: string; reasons: Record<string, string> }) {
  const [state, action] = useActionState(submitReport, null);
  const [files, setFiles] = useState<string[]>([]);
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      <input type="hidden" name="target_type" value={type} /><input type="hidden" name="target_id" value={id} /><input type="hidden" name="evidence" value={files.join(",")} />
      {name && <p className="text-sm">Cible du signalement : <strong>{name}</strong></p>}
      <div><label className="label" htmlFor="reason">Motif</label><select id="reason" name="reason" required className="input" defaultValue=""><option value="" disabled>Choisir…</option>{Object.entries(reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div><label className="label" htmlFor="details">Que s&apos;est-il passé ?</label><textarea id="details" name="details" required minLength={10} maxLength={3000} rows={6} className="input" placeholder="Dates, montants, échanges, ce qui vous a paru suspect…" />{state?.fieldErrors?.details && <p className="mt-1 text-xs text-danger">{state.fieldErrors.details}</p>}</div>
      <div><span className="label">Preuves (facultatif — jusqu&apos;à 5 fichiers, stockés de façon privée)</span>
        <ImageUploader bucket="private-documents" userId={userId} folder="reports" accept="image/jpeg,image/png,image/webp,application/pdf" multiple maxFiles={5} label="Joindre des preuves" onUploaded={(p) => setFiles((f) => [...f, ...p].slice(0, 5))} />
        {files.length > 0 && <p className="hint">{files.length} fichier(s) joint(s).</p>}</div>
      <div aria-live="polite">{state?.error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}{state?.ok && <p className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{state.message}</p>}</div>
      <SubmitButton confirm="Envoyer ce signalement à la modération ?">Envoyer le signalement</SubmitButton>
    </form>
  );
}
