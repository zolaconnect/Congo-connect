import type { Metadata } from "next";
import SearchFilters from "@/components/SearchFilters";
import SearchResults, { isUuid } from "@/components/SearchResults";
import { getCategoryTree, getZones } from "@/lib/data";

export const metadata: Metadata = { title: "Rechercher un professionnel", description: "Recherchez par métier, quartier, budget, disponibilité, vérification et note.", alternates: { canonical: "/recherche" } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [{ roots, flat, fromDb }, zones] = await Promise.all([getCategoryTree(), getZones()]);
  const cat = sp.categorie ? flat.find((c) => c.slug === sp.categorie) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const query = { q: sp.q, categorie: sp.categorie, zone: sp.zone, quartier: sp.quartier, budget: sp.budget, dispo: sp.dispo, verifie: sp.verifie, note: sp.note, tri: sp.tri };
  const filterValues = { q: sp.q, category: sp.categorie, zone: sp.zone, quartier: sp.quartier, budget: sp.budget, availability: sp.dispo, verified: sp.verifie, rating: sp.note, sort: sp.tri };
  return (
    <div className="container-x py-8">
      <h1 className="text-3xl font-bold tracking-tight">Rechercher</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <details className="rounded-xl bg-surface2 p-1 lg:hidden"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 font-semibold">Filtres<span aria-hidden>+</span></summary><div className="p-2"><SearchFilters action="/recherche" values={filterValues} zones={zones} categories={roots} /></div></details>
          <div className="hidden lg:block"><SearchFilters action="/recherche" values={filterValues} zones={zones} categories={roots} /></div>
        </aside>
        <section><SearchResults basePath="/recherche" query={query} params={{ q: sp.q, category: cat && fromDb && isUuid(cat.id) ? cat.id : undefined, zone: Number(sp.zone) || undefined, quartier: sp.quartier, budget: Number(sp.budget) || undefined, availability: sp.dispo, verified: sp.verifie === "1", minRating: Number(sp.note) || 0, sort: sp.tri, page }} /></section>
      </div>
    </div>
  );
}
