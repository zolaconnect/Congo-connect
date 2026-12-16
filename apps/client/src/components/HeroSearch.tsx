import { MapPin, Search } from "lucide-react";
import type { Category } from "@/lib/categories";
import type { Zone } from "@/lib/data";

/** Recherche en deux listes déroulantes (métier + arrondissement), GET sans JavaScript. */
export default function HeroSearch({ roots, zones }: { roots: Category[]; zones: Zone[] }) {
  return (
    <form action="/recherche" role="search" aria-label="Rechercher un professionnel" className="grid gap-3 sm:grid-cols-[1fr_16rem_auto]">
      <label className="relative block"><span className="sr-only">Métier</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2" />
        <select name="categorie" defaultValue="" className="input h-14 appearance-none pl-12 font-medium">
          <option value="">Quel service ?</option>
          {roots.filter((c) => !c.parent_slug && !c.parent_id).map((r) => (
            <optgroup key={r.slug} label={r.name}><option value={r.slug}>Toute la catégorie</option>{r.children?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</optgroup>
          ))}
        </select>
      </label>
      <label className="relative block"><span className="sr-only">Arrondissement</span>
        <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2" />
        <select name="zone" defaultValue="" className="input h-14 appearance-none pl-12 font-medium">
          <option value="">Tout Brazzaville</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </label>
      <button className="btn-primary h-14 px-8 text-base">Rechercher</button>
    </form>
  );
}
