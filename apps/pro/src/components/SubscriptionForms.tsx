"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { requestPromotion, requestSubscription } from "@/lib/actions/provider";
import { fcfa } from "@/lib/format";
import { useState } from "react";

export function PremiumForm({ price }: { price: number }) {
  return (
    <ActionForm action={requestSubscription} className="space-y-3"><div><label className="label" htmlFor="ref">Référence du paiement Mobile Money</label><input id="ref" name="reference" maxLength={80} placeholder="Ex. numéro de transaction" className="input" /><p className="hint">Payez {fcfa(price)} directement à CONGO CONNECT selon les instructions de l&apos;équipe, puis indiquez la référence. L&apos;offre s&apos;active dès confirmation manuelle.</p></div><SubmitButton confirm={`Demander Premium (${fcfa(price)}/mois) ?`}>Demander Premium</SubmitButton></ActionForm>
  );
}
export function PromotionForm({ unit, categories, services }: { unit: number; categories: { id: string; name: string }[]; services: { id: string; title: string }[] }) {
  const [w, setW] = useState(1);
  return (
    <ActionForm action={requestPromotion} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2"><div><label className="label" htmlFor="pc">Catégorie à promouvoir</label><select id="pc" name="category_id" required defaultValue="" className="input"><option value="" disabled>Choisir…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="ps">Service mis en avant</label><select id="ps" name="service_id" className="input"><option value="">Mon profil en général</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></div>
        <div><label className="label" htmlFor="pw">Durée (semaines)</label><input id="pw" name="weeks" type="number" min={1} max={26} value={w} onChange={(e) => setW(Math.max(1, Math.min(26, Number(e.target.value) || 1)))} className="input" /></div>
        <div><label className="label" htmlFor="pr">Référence du paiement</label><input id="pr" name="reference" maxLength={80} className="input" /></div></div>
      <p className="text-sm">Total : <strong>{fcfa(unit * w)}</strong> ({fcfa(unit)} / semaine). Votre profil sera étiqueté « Sponsorisé ».</p>
      <SubmitButton confirm={`Demander une promotion de ${w} semaine(s) pour ${fcfa(unit * w)} ?`}>Demander la promotion</SubmitButton>
    </ActionForm>
  );
}
