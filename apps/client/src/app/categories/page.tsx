import Link from "next/link";
import type { Metadata } from "next";
import TradeImage from "@/components/TradeImage";
import { CategoryIcon } from "@/components/icons";
import { getCategoryTree } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = { title: "Catégories de services", description: "Bâtiment, informatique, beauté, photographie, couture, éducation, nettoyage, événementiel, automobile, transport : trouvez le bon professionnel.", alternates: { canonical: "/categories" } };

export default async function Page() {
  const { roots } = await getCategoryTree();
  return (
    <div className="container-x py-12">
      <h1 className="h-section !text-4xl">Catégories de services</h1>
      <p className="mt-3 max-w-2xl text-muted">Dix grandes catégories, douze métiers illustrés. Choisissez un domaine pour découvrir les professionnels.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {roots.map((r, i) => (
          <article key={r.slug} className="group card overflow-hidden transition hover:border-brand/60">
            <Link href={`/categories/${r.slug}`} className="block"><TradeImage file={r.image} alt={`${r.name} — illustration`} ratio="aspect-[16/8]" priority={i < 2} sizes="(min-width:768px) 50vw, 100vw" /></Link>
            <div className="p-5">
              <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><CategoryIcon name={r.icon} className="h-6 w-6" /></span>
                <div><h2 className="text-xl font-bold"><Link href={`/categories/${r.slug}`} className="hover:text-brand">{r.name}</Link></h2><p className="mt-1 text-sm text-muted">{r.description}</p></div></div>
              {r.children && r.children.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">{r.children.map((c) => (
                  <li key={c.slug}><Link href={`/categories/${c.slug}`} className="chip transition hover:border-brand hover:text-brand"><span className="relative block h-5 w-5 overflow-hidden rounded-full"><TradeImage file={c.image} alt="" ratio="aspect-square" hover={false} sizes="20px" /></span>{c.name}</Link></li>
                ))}</ul>
              )}
              {r.provider_count != null && <p className="mt-4 text-xs text-muted">{r.provider_count} professionnel{r.provider_count > 1 ? "s" : ""} inscrit{r.provider_count > 1 ? "s" : ""}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
