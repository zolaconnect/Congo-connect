import { MapPin, Briefcase } from "lucide-react";
import type { Category } from "@/lib/categories";
import type { Zone } from "@/lib/data";

/** Recherche en deux listes déroulantes (métier + arrondissement), GET sans JavaScript. */
export default function HeroSearch({ roots, zones }: { roots: Category[]; zones: Zone[] }) {
  return (
    <form action="/recherche" role="search" aria-label="Rechercher un professionnel" className="card flex flex-col gap-2 rounded-3xl p-2 text-left sm:flex-row sm:items-center">
      <label className="relative flex-1"><span className="sr-only">Métier</span>
        <Briefcase className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" />
        <select name="categorie" defaultValue="" className="input !border-0 !bg-transparent !py-3.5 pl-12 focus:!ring-0">
          <option value="">Tous les métiers</option>
          {roots.filter((c) => !c.parent_slug && !c.parent_id).map((r) => (
            <optgroup key={r.slug} label={r.name}><option value={r.slug}>Toute la catégorie</option>{r.children?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>
          ))}
        </select>
      </label>
      <label className="relative sm:w-64 sm:border-l sm:border-line"><span className="sr-only">Arrondissement</span>
        <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" />
        <select name="zone" defaultValue="" className="input !border-0 !bg-transparent !py-3.5 pl-12 focus:!ring-0">
          <option value="">Tout Brazzaville</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </label>
      <button className="btn-primary rounded-2xl sm:px-8">Rechercher</button>
    </form>
  );
}
