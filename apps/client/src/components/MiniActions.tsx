"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { acceptProposal, cancelRequest, completeRequest, submitReview } from "@/lib/actions/client";
import { useState } from "react";

export const AcceptButton = ({ proposalId, requestId }: { proposalId: string; requestId: string }) => (
  <ActionForm action={acceptProposal}><input type="hidden" name="id" value={proposalId} /><input type="hidden" name="request_id" value={requestId} /><SubmitButton className="btn-primary btn-sm" confirm="Choisir cette proposition ? Les autres seront déclinées.">Choisir ce prestataire</SubmitButton></ActionForm>
);
export const CompleteButton = ({ id }: { id: string }) => (
  <ActionForm action={completeRequest}><input type="hidden" name="id" value={id} /><SubmitButton confirm="Confirmer que la prestation est terminée ? Vous pourrez ensuite laisser un avis.">Marquer comme terminée</SubmitButton></ActionForm>
);
export const CancelButton = ({ id }: { id: string }) => (
  <ActionForm action={cancelRequest}><input type="hidden" name="id" value={id} /><SubmitButton className="btn-outline" confirm="Annuler cette demande ? Cette action est définitive.">Annuler la demande</SubmitButton></ActionForm>
);
export function ReviewForm({ requestId, providerId }: { requestId: string; providerId: string }) {
  const [r, setR] = useState(5);
  return (
    <ActionForm action={submitReview} className="space-y-3">
      <input type="hidden" name="request_id" value={requestId} /><input type="hidden" name="provider_id" value={providerId} /><input type="hidden" name="rating" value={r} />
      <div role="radiogroup" aria-label="Note" className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={r === n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} onClick={() => setR(n)} className={`text-3xl leading-none transition ${n <= r ? "text-amber-400" : "text-line"}`}>★</button>)}</div>
      <textarea name="comment" maxLength={1500} rows={4} className="input" placeholder="Racontez votre expérience (ponctualité, qualité, prix…)" aria-label="Commentaire" />
      <SubmitButton confirm="Publier cet avis ? Il ne pourra plus être modifié.">Publier mon avis</SubmitButton>
    </ActionForm>
  );
}
