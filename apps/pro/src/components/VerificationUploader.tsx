"use client";
import { useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { addVerificationDocs } from "@/lib/actions/provider";
const TYPES = [["id_card", "Carte nationale d'identité"], ["passport", "Passeport"], ["driver_license", "Permis de conduire"], ["selfie", "Selfie avec la pièce"], ["business_proof", "Justificatif d'activité"], ["other", "Autre"]];
export default function VerificationUploader({ userId, requestId }: { userId: string; requestId: string }) {
  const [type, setType] = useState("id_card"); const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-3"><div><label className="label" htmlFor="doc-type">Type de document</label><select id="doc-type" value={type} onChange={(e) => setType(e.target.value)} className="input max-w-sm">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <ImageUploader bucket="private-documents" userId={userId} folder={`verification/${requestId}`} accept="image/jpeg,image/png,image/webp,application/pdf" label="Téléverser le document" onUploaded={async (_p, metas) => { const r = await addVerificationDocs(requestId, type, metas); setMsg(r?.error ?? r?.message ?? null); }} />
      {msg && <p className="text-sm text-muted" aria-live="polite">{msg}</p>}</div>
  );
}
