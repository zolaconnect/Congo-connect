import Link from "next/link";
import { SearchX } from "lucide-react";
import ProviderCard from "./ProviderCard";
import SetupNotice from "./SetupNotice";
import { appUrl } from "@/lib/apps";
import { searchProviders, type SearchParams } from "@/lib/data";

export const isUuid = (s?: string | null) => !!s && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export default async function SearchResults({ params, basePath, query }: { params: SearchParams; basePath: string; query: Record<string, string | undefined> }) {
  const limit = 12;
  const { rows, total, error } = await searchProviders({ ...params, limit });
  const page = params.page ?? 1; const pages = Math.max(1, Math.ceil(total / limit));
  const href = (p: number) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(query)) if (v) u.set(k, v); if (p > 1) u.set("page", String(p)); const s = u.toString(); return s ? `${basePath}?${s}` : basePath; };

  if (error === "not_configured") return <SetupNotice inline />;
  if (error) return <div role="alert" className="card p-6 text-danger">La recherche est momentanément indisponible. Réessayez dans un instant.</div>;
  const noFilter = Object.values(query).every((v) => !v);
  if (!rows.length && noFilter) return (
    <div className="card grid place-items-center gap-3 p-10 text-center">
      <SearchX className="h-10 w-10 text-muted" /><h2 className="text-lg font-bold">Aucun professionnel n&apos;est encore inscrit</h2>
      <p className="max-w-md text-sm text-muted">CONGO CONNECT vient de démarrer à Brazzaville : les premiers profils arrivent. Publiez dès maintenant votre demande, ou inscrivez-vous si vous êtes professionnel(le).</p>
      <div className="flex flex-wrap justify-center gap-3"><Link href="/espace-client/demandes/nouvelle" className="btn-primary">Publier une demande</Link><a href={appUrl("pro", "/inscription")} className="btn-outline">Je suis professionnel(le)</a></div>
    </div>
  );
  if (!rows.length) return (
    <div className="card grid place-items-center gap-3 p-10 text-center">
      <SearchX className="h-10 w-10 text-muted" /><h2 className="text-lg font-bold">Aucun professionnel ne correspond</h2>
      <p className="max-w-md text-sm text-muted">Élargissez vos critères, ou publiez une demande : les professionnels concernés vous répondront.</p>
      <div className="flex flex-wrap justify-center gap-3"><Link href={basePath} className="btn-outline">Réinitialiser les filtres</Link><Link href="/espace-client/demandes/nouvelle" className="btn-primary">Publier une demande</Link></div>
    </div>
  );
  return (
    <div>
      <p className="mb-4 text-sm text-muted" aria-live="polite">{total} professionnel{total > 1 ? "s" : ""} trouvé{total > 1 ? "s" : ""}</p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{rows.map((p) => <ProviderCard key={p.id} p={p} />)}</div>
      {pages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
          {page > 1 && <Link href={href(page - 1)} className="btn-outline btn-sm" rel="prev">← Précédent</Link>}
          <span className="px-3 text-sm text-muted">Page {page} / {pages}</span>
          {page < pages && <Link href={href(page + 1)} className="btn-outline btn-sm" rel="next">Suivant →</Link>}
        </nav>
      )}
    </div>
  );
}
