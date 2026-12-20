"use client";
import { useState } from "react";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import ImageUploader from "@/components/ImageUploader";
import { requestPromotion, requestSubscription } from "@/lib/actions/provider";
import { fcfa } from "@/lib/format";

/** Paiement par lien externe : payer, joindre la capture d'écran, envoyer. Bloqué tant que le lien n'est pas configuré. */
function PayPanel({ link, amount, userId, proof, setProof }: { link: string; amount: number; userId: string; proof: string; setProof: (p: string) => void }) {
  if (!link) return <p className="rounded-xl bg-surface-2 p-4 text-sm text-muted">Le paiement en ligne n&apos;est pas encore disponible. Revenez bientôt.</p>;
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Payez {fcfa(amount)} avec le bouton ci-dessous.</li>
        <li>Faites une capture d&apos;écran de la confirmation de paiement.</li>
        <li>Joignez-la ici : nous activons votre offre après vérification.</li>
      </ol>
      <a href={link} target="_blank" rel="noopener noreferrer" className="btn-primary w-full justify-center">Payer {fcfa(amount)} en ligne</a>
      <div>
        <p className="label">Capture d&apos;écran du paiement</p>
        <ImageUploader bucket="private-documents" userId={userId} folder="payment-proofs" label={proof ? "Remplacer la capture" : "Choisir une capture"} onUploaded={(paths) => { if (paths[0]) setProof(paths[0]); }} />
        {proof && <p className="mt-1 text-sm text-ok">Capture reçue.</p>}
        <p className="hint">Seule l&apos;équipe CONGO CONNECT la voit. Elle est supprimée après vérification.</p>
      </div>
      <input type="hidden" name="proof" value={proof} />
      <div><label className="label" htmlFor="ref">Référence de la transaction (facultatif)</label><input id="ref" name="reference" maxLength={80} className="input" /></div>
    </div>
  );
}

export function PremiumForm({ price, link, userId }: { price: number; link: string; userId: string }) {
  const [proof, setProof] = useState("");
  return (
    <ActionForm action={requestSubscription} className="space-y-3">
      <PayPanel link={link} amount={price} userId={userId} proof={proof} setProof={setProof} />
      {link && <SubmitButton disabled={!proof}>J&apos;ai payé : envoyer ma demande</SubmitButton>}
    </ActionForm>
  );
}

export function PromotionForm({ unit, categories, services, link, userId }: { unit: number; categories: { id: string; name: string }[]; services: { id: string; title: string }[]; link: string; userId: string }) {
  const [w, setW] = useState(1); const [proof, setProof] = useState("");
  if (!link) return <PayPanel link="" amount={unit} userId={userId} proof="" setProof={() => {}} />;
  return (
    <ActionForm action={requestPromotion} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="pc">Catégorie à promouvoir</label><select id="pc" name="category_id" required defaultValue="" className="input"><option value="" disabled>Choisir…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="ps">Service mis en avant</label><select id="ps" name="service_id" className="input"><option value="">Mon profil en général</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></div>
        <div><label className="label" htmlFor="pw">Durée (semaines)</label><input id="pw" name="weeks" type="number" min={1} max={26} value={w} onChange={(e) => setW(Math.max(1, Math.min(26, Number(e.target.value) || 1)))} className="input" /></div>
      </div>
      <p className="text-sm">Total : <strong>{fcfa(unit * w)}</strong> ({fcfa(unit)} / semaine). Votre profil sera étiqueté « Sponsorisé ».</p>
      <PayPanel link={link} amount={unit * w} userId={userId} proof={proof} setProof={setProof} />
      <SubmitButton disabled={!proof}>J&apos;ai payé : envoyer ma demande</SubmitButton>
    </ActionForm>
  );
}
