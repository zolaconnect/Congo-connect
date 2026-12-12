import { SlidersHorizontal } from "lucide-react";
import type { Category } from "@/lib/categories";
import type { Zone } from "@/lib/data";

export type FilterValues = { q?: string; category?: string; zone?: string; quartier?: string; budget?: string; availability?: string; verified?: string; rating?: string; sort?: string };

/** Formulaire de filtres en GET : fonctionne sans JavaScript, URLs partageables et indexables. */
export default function SearchFilters({ action, values, zones, categories, lockCategory = false }: { action: string; values: FilterValues; zones: Zone[]; categories: Category[]; lockCategory?: boolean }) {
  return (
    <form action={action} className="card space-y-4 p-5" role="search" aria-label="Filtres de recherche">
      <h2 className="flex items-center gap-2 font-bold"><SlidersHorizontal className="h-4 w-4 text-brand" />Filtres</h2>
      <div><label className="label" htmlFor="f-q">Mot-clé</label><input id="f-q" name="q" defaultValue={values.q} maxLength={80} placeholder="Fuite, tresses, ordinateur…" className="input" /></div>
      {!lockCategory && (
        <div><label className="label" htmlFor="f-cat">Métier / catégorie</label>
          <select id="f-cat" name="categorie" defaultValue={values.category ?? ""} className="input"><option value="">Tous les métiers</option>
            {categories.filter((c) => !c.parent_slug && !c.parent_id).map((r) => (
              <optgroup key={r.slug} label={r.name}><option value={r.slug}>Toute la catégorie</option>{r.children?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>
            ))}
          </select></div>
      )}
      <div><label className="label" htmlFor="f-zone">Arrondissement</label>
        <select id="f-zone" name="zone" defaultValue={values.zone ?? ""} className="input"><option value="">Tout Brazzaville</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select></div>
      <details className="group rounded-xl border border-line"><summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">Plus de filtres<span className="text-gold transition group-open:rotate-45" aria-hidden>+</span></summary><div className="space-y-4 border-t border-line p-4">
      <div><label className="label" htmlFor="f-quartier">Quartier</label><input id="f-quartier" name="quartier" defaultValue={values.quartier} maxLength={80} placeholder="Ex. Mfilou, Plateau…" className="input" /></div>
      <div><label className="label" htmlFor="f-budget">Budget maximum (FCFA)</label><input id="f-budget" name="budget" type="number" min={0} step={500} inputMode="numeric" defaultValue={values.budget} className="input" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="f-av">Disponibilité</label><select id="f-av" name="dispo" defaultValue={values.availability ?? ""} className="input"><option value="">Toutes</option><option value="available">Disponible</option><option value="busy">Occupé</option></select></div>
        <div><label className="label" htmlFor="f-rt">Note min.</label><select id="f-rt" name="note" defaultValue={values.rating ?? ""} className="input"><option value="">Toutes</option><option value="3">3★ et +</option><option value="4">4★ et +</option><option value="4.5">4,5★ et +</option></select></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="verifie" value="1" defaultChecked={values.verified === "1"} className="h-4 w-4 accent-[var(--brand)]" />Identité vérifiée uniquement</label>
      <div><label className="label" htmlFor="f-sort">Trier par</label>
        <select id="f-sort" name="tri" defaultValue={values.sort ?? "recommended"} className="input"><option value="recommended">Recommandés</option><option value="rating">Mieux notés</option><option value="recent">Plus récents</option><option value="price_asc">Prix croissant</option></select></div>
      </div></details>
      <button className="btn-primary w-full">Appliquer</button>
    </form>
  );
}
