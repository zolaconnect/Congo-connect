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
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold tracking-tight">Rechercher un professionnel</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside><SearchFilters action="/recherche" values={{ q: sp.q, category: sp.categorie, zone: sp.zone, quartier: sp.quartier, budget: sp.budget, availability: sp.dispo, verified: sp.verifie, rating: sp.note, sort: sp.tri }} zones={zones} categories={roots} /></aside>
        <section><SearchResults basePath="/recherche" query={query} params={{ q: sp.q, category: cat && fromDb && isUuid(cat.id) ? cat.id : undefined, zone: Number(sp.zone) || undefined, quartier: sp.quartier, budget: Number(sp.budget) || undefined, availability: sp.dispo, verified: sp.verifie === "1", minRating: Number(sp.note) || 0, sort: sp.tri, page }} /></section>
      </div>
    </div>
  );
}
