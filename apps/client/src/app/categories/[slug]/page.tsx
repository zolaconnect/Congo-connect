import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import TradeImage from "@/components/TradeImage";
import CategoryCard from "@/components/CategoryCard";
import SearchFilters from "@/components/SearchFilters";
import SearchResults, { isUuid } from "@/components/SearchResults";
import { CategoryIcon } from "@/components/icons";
import { getCategoryTree, getZones } from "@/lib/data";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const { flat } = await getCategoryTree(); const c = flat.find((x) => x.slug === slug);
  if (!c) return { title: "Catégorie introuvable" };
  return { title: `${c.name} à Brazzaville`, description: c.description, alternates: { canonical: `/categories/${slug}` }, openGraph: { images: c.image ? [`/images/congo-connect/${c.image}`] : undefined } };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params; const sp = await searchParams;
  const [{ roots, flat, fromDb }, zones] = await Promise.all([getCategoryTree(), getZones()]);
  const cat = flat.find((c) => c.slug === slug); if (!cat) notFound();
  const root = roots.find((r) => r.slug === slug) ?? roots.find((r) => r.children?.some((c) => c.slug === slug));
  const children = roots.find((r) => r.slug === slug)?.children ?? [];
  const siblings = root && root.slug !== slug ? root.children?.filter((c) => c.slug !== slug) ?? [] : [];
  const page = Math.max(1, Number(sp.page) || 1);
  const query = { q: sp.q, zone: sp.zone, quartier: sp.quartier, budget: sp.budget, dispo: sp.dispo, verifie: sp.verifie, note: sp.note, tri: sp.tri };

  return (
    <div className="container-x py-10">
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted"><Link href="/categories" className="hover:text-brand">Catégories</Link>{root && root.slug !== slug && <> / <Link href={`/categories/${root.slug}`} className="hover:text-brand">{root.name}</Link></>} / <span className="text-ink">{cat.name}</span></nav>
      <header className="card mt-4 grid overflow-hidden md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10 text-brand"><CategoryIcon name={cat.icon} className="h-6 w-6" /></span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{cat.name}</h1>
          <p className="mt-3 text-muted">{cat.description}</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href={`/espace-client/demandes/nouvelle?categorie=${slug}`} className="btn-primary">Publier une demande</Link><Link href="/inscription?role=provider" className="btn-outline">Je suis {cat.name.toLowerCase()}</Link></div>
        </div>
        <TradeImage file={cat.image} alt={`${cat.name} — image illustrative du métier`} ratio="aspect-[4/3] md:aspect-auto md:h-full md:min-h-72" priority sizes="(min-width:768px) 45vw, 100vw" hover={false} />
      </header>

      {children.length > 0 && (<section className="mt-10" aria-labelledby="sub"><h2 id="sub" className="text-xl font-bold">Métiers de cette catégorie</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children.map((c) => <CategoryCard key={c.slug} c={c} />)}</div></section>)}

      <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside><SearchFilters action={`/categories/${slug}`} values={{ q: sp.q, zone: sp.zone, quartier: sp.quartier, budget: sp.budget, availability: sp.dispo, verified: sp.verifie, rating: sp.note, sort: sp.tri }} zones={zones} categories={roots} lockCategory /></aside>
        <section aria-labelledby="pros"><h2 id="pros" className="mb-4 text-xl font-bold">Professionnels : {cat.name}</h2>
          <SearchResults basePath={`/categories/${slug}`} query={query} params={{ q: sp.q, category: fromDb && isUuid(cat.id) ? cat.id : undefined, zone: Number(sp.zone) || undefined, quartier: sp.quartier, budget: Number(sp.budget) || undefined, availability: sp.dispo, verified: sp.verifie === "1", minRating: Number(sp.note) || 0, sort: sp.tri, page }} />
        </section>
      </div>
      {siblings.length > 0 && (<section className="mt-14"><h2 className="text-xl font-bold">Dans la même catégorie</h2><div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{siblings.map((c) => <CategoryCard key={c.slug} c={c} />)}</div></section>)}
    </div>
  );
}
