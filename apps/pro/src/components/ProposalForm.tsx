"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { submitProposal } from "@/lib/actions/provider";
export default function ProposalForm({ requestId, budget }: { requestId: string; budget?: string }) {
  return (
    <ActionForm action={submitProposal} className="space-y-3"><input type="hidden" name="request_id" value={requestId} />
      <div><label className="label" htmlFor="message">Votre proposition</label><textarea id="message" name="message" required minLength={10} maxLength={2000} rows={5} className="input" placeholder="Ce que vous ferez, matériel inclus ou non, disponibilité, conditions…" /></div>
      <div className="grid gap-3 sm:grid-cols-2"><div><label className="label" htmlFor="price">Prix proposé (FCFA)</label><input id="price" name="price" type="number" min={0} step={500} required inputMode="numeric" className="input" />{budget && <p className="hint">Budget du client : {budget}</p>}</div><div><label className="label" htmlFor="estimated_days">Délai estimé (jours)</label><input id="estimated_days" name="estimated_days" type="number" min={0} max={365} className="input" /></div></div>
      <SubmitButton confirm="Envoyer cette proposition au client ?">Envoyer ma proposition</SubmitButton>
    </ActionForm>
  );
}
