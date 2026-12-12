"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { saveService } from "@/lib/actions/provider";
import { PRICE_UNITS } from "@/lib/format";
import type { Category } from "@/lib/categories";

export default function ServiceForm({ categories, initial }: { categories: Category[]; initial?: { id: string; title: string; description: string; category_id: string | null; price_from: number | null; price_to: number | null; price_unit: string } }) {
  return (
    <ActionForm action={saveService} resetOnSuccess={!initial} className="space-y-3">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Titre du service</label><input name="title" defaultValue={initial?.title} required minLength={3} maxLength={120} className="input" /></div>
        <div><label className="label">Catégorie</label><select name="category_id" defaultValue={initial?.category_id ?? ""} className="input"><option value="">Même que mon profil</option>{categories.flatMap((r) => r.children ?? [r]).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></div>
      <div><label className="label">Description</label><textarea name="description" defaultValue={initial?.description} maxLength={2000} rows={3} className="input" /></div>
      <div className="grid gap-3 sm:grid-cols-3"><div><label className="label">Prix min (FCFA)</label><input name="price_from" type="number" min={0} step={500} defaultValue={initial?.price_from ?? ""} className="input" /></div><div><label className="label">Prix max (FCFA)</label><input name="price_to" type="number" min={0} step={500} defaultValue={initial?.price_to ?? ""} className="input" /></div><div><label className="label">Par</label><select name="price_unit" defaultValue={initial?.price_unit ?? "prestation"} className="input">{PRICE_UNITS.map((u) => <option key={u}>{u}</option>)}</select></div></div>
      <SubmitButton>{initial ? "Mettre à jour" : "Ajouter le service"}</SubmitButton>
    </ActionForm>
  );
}
