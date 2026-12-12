"use client";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ActionForm";
import ImageUploader from "@/components/ImageUploader";
import { createRequest } from "@/lib/actions/client";
import type { Category } from "@/lib/categories";
import type { Zone } from "@/lib/data";

export default function RequestForm({ userId, categories, zones, defaultCategory, target }: { userId: string; categories: Category[]; zones: Zone[]; defaultCategory?: string; target?: { id: string; name: string } }) {
  const [state, action] = useActionState(createRequest, null);
  const [photos, setPhotos] = useState<string[]>([]);
  const fe = (k: string) => state?.fieldErrors?.[k] ? <p className="mt-1 text-xs text-danger">{state.fieldErrors[k]}</p> : null;
  const cities = Object.groupBy(zones, (z) => z.city);
  return (
    <form action={action} className="card space-y-5 p-6">
      <input type="hidden" name="photos" value={photos.join(",")} />
      {target && <><input type="hidden" name="target_provider_id" value={target.id} /><p className="rounded-lg bg-brand/10 p-3 text-sm">Demande directe adressée à <strong>{target.name}</strong> (seul ce professionnel la verra).</p></>}
      <div><label className="label" htmlFor="title">Titre</label><input id="title" name="title" required minLength={5} maxLength={120} className="input" placeholder="Ex. Fuite sous l'évier de la cuisine" />{fe("title")}</div>
      <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" required minLength={10} maxLength={3000} rows={5} className="input" placeholder="Décrivez le besoin, l'urgence, les contraintes…" />{fe("description")}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="category_id">Catégorie</label>
          <select id="category_id" name="category_id" required defaultValue={categories.flatMap((r) => r.children ?? []).find((c) => c.slug === defaultCategory)?.id ?? categories.find((r) => r.slug === defaultCategory)?.id ?? ""} className="input"><option value="" disabled>Choisir…</option>
            {categories.map((r) => <optgroup key={r.slug} label={r.name}><option value={r.id}>{r.name} (général)</option>{r.children?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}</select>{fe("category_id")}</div>
        <div><label className="label" htmlFor="zone_id">Arrondissement</label>
          <select id="zone_id" name="zone_id" required defaultValue="" className="input"><option value="" disabled>Choisir…</option>{Object.entries(cities).map(([c, l]) => <optgroup key={c} label={c}>{l!.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</optgroup>)}</select>{fe("zone_id")}</div>
        <div><label className="label" htmlFor="quartier">Quartier</label><input id="quartier" name="quartier" maxLength={80} className="input" /><p className="hint">Seul le quartier est visible : ne donnez pas votre adresse exacte publiquement.</p></div>
        <div><label className="label" htmlFor="desired_date">Date souhaitée</label><input id="desired_date" name="desired_date" type="date" className="input" />{fe("desired_date")}</div>
        <div><label className="label" htmlFor="budget_min">Budget min. (FCFA)</label><input id="budget_min" name="budget_min" type="number" min={0} step={500} inputMode="numeric" className="input" /></div>
        <div><label className="label" htmlFor="budget_max">Budget max. (FCFA)</label><input id="budget_max" name="budget_max" type="number" min={0} step={500} inputMode="numeric" className="input" />{fe("budget_max")}</div>
      </div>
      <div><span className="label">Photos (facultatif, 4 max)</span><ImageUploader bucket="request-photos" userId={userId} folder="requests" multiple maxFiles={4} label="Ajouter des photos" onUploaded={(p) => setPhotos((x) => [...x, ...p].slice(0, 4))} />{photos.length > 0 && <p className="hint">{photos.length} photo(s) ajoutée(s).</p>}</div>
      {state?.error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
      <SubmitButton pendingText="Publication…">Publier la demande</SubmitButton>
    </form>
  );
}
