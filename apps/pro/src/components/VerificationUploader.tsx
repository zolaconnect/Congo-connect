"use client";
import { useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { addVerificationDocs } from "@/lib/actions/provider";

const TYPES: Record<number, [string, string][]> = {
  1: [["id_card", "Carte nationale d'identité"], ["passport", "Passeport"], ["driver_license", "Permis de conduire"], ["nui", "NUI"]],
  2: [["business_register", "Registre de commerce"], ["business_proof", "Autre document légal d'activité"], ["other", "Autre document"]],
  3: [["selfie", "Selfie"]],
};
const HELP: Record<number, string> = {
  1: "Photographiez ou scannez la page lisible de votre document, en entier et sans reflet.",
  2: "Joignez un document légal à votre nom ou au nom de votre activité (registre de commerce, patente, attestation…).",
  3: "Prenez un selfie net, visage découvert, en tenant votre pièce d'identité à côté de votre visage.",
};
export default function VerificationUploader({ userId, requestId, level }: { userId: string; requestId: string; level: number }) {
  const options = TYPES[level] ?? TYPES[1];
  const [type, setType] = useState(options[0][0]); const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{HELP[level]}</p>
      {options.length > 1 && <div><label className="label" htmlFor="doc-type">Type de document</label><select id="doc-type" value={type} onChange={(e) => setType(e.target.value)} className="input max-w-sm">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>}
      <ImageUploader bucket="private-documents" userId={userId} folder={`verification/${requestId}`} accept={level === 3 ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,application/pdf"} label={level === 3 ? "Téléverser mon selfie" : "Téléverser le document"} onUploaded={async (_p, metas) => { const r = await addVerificationDocs(requestId, type, metas); setMsg(r?.error ?? r?.message ?? null); }} />
      {msg && <p className="text-sm text-muted" aria-live="polite">{msg}</p>}
    </div>
  );
}
