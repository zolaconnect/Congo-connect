import { Search, MapPin } from "lucide-react";
import type { Zone } from "@/lib/data";

export default function SearchBar({ zones, placeholder, defaults, button = "Trouver un professionnel" }: { zones: Zone[]; placeholder: string; defaults?: { q?: string; zone?: string }; button?: string }) {
  return (
    <form action="/recherche" role="search" className="card flex flex-col gap-2 p-2 sm:flex-row sm:items-center">
      <label className="relative flex-1"><span className="sr-only">Métier ou service</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input name="q" defaultValue={defaults?.q} maxLength={80} placeholder={placeholder} className="input !border-0 !bg-transparent !py-3 pl-11 focus:!ring-0" />
      </label>
      <label className="relative sm:w-56 sm:border-l sm:border-line"><span className="sr-only">Zone</span>
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <select name="zone" defaultValue={defaults?.zone ?? ""} className="input !border-0 !bg-transparent !py-3 pl-11 focus:!ring-0">
          <option value="">Toutes les zones</option>
          {Object.entries(Object.groupBy(zones, (z) => z.city)).map(([city, list]) => (
            <optgroup key={city} label={city}>{list!.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</optgroup>
          ))}
        </select>
      </label>
      <button className="btn-primary sm:px-7">{button}</button>
    </form>
  );
}
