import Link from "next/link";
import { MapPin, Megaphone } from "lucide-react";
import TradeImage from "./TradeImage";
import RemoteImage from "./RemoteImage";
import TrustBadge from "./TrustBadge";
import { Stars } from "./Stars";
import { AVAILABILITY, initials, priceRange } from "@/lib/format";
import { publicImageUrl } from "@/lib/supabase/env";
import type { ProviderCardData } from "@/lib/data";

/**
 * Carte professionnel. Sans photo de portfolio, on affiche l'image ILLUSTRATIVE du métier avec une mention explicite :
 * elle ne représente jamais la personne inscrite.
 */
export default function ProviderCard({ p }: { p: ProviderCardData }) {
  const cover = publicImageUrl(p.cover_path);
  const av = AVAILABILITY[p.availability];
  return (
    <article className="group card relative overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand/60">
      <Link href={`/professionnels/${p.slug}`} className="block" aria-label={`Voir le profil de ${p.business_name}`}>
        <div className="relative">
          {cover ? <RemoteImage src={cover} alt={`Réalisation de ${p.business_name}`} className="img-zoom" /> : <TradeImage file={p.category_image} alt={`Illustration : ${p.category_name ?? "métier"}`} />}
          {!cover && <span className="absolute bottom-2 left-2 rounded-full bg-night/80 px-2 py-0.5 text-[10px] font-medium text-white">Image illustrative du métier</span>}
          {p.is_promoted && <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-night"><Megaphone className="h-3 w-3" />Sponsorisé</span>}
          {p.is_demo && <span className="absolute left-2 top-2 rounded-full bg-warn px-2 py-0.5 text-[10px] font-bold text-black">DÉMO</span>}
        </div>
        <div className="p-4">
          <div className="flex items-start gap-3">
            {p.avatar_url
              ? <img src={p.avatar_url} alt="" loading="lazy" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full border border-line object-cover" />
              : <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand/15 text-sm font-bold text-brand">{initials(p.business_name)}</span>}
            <div className="min-w-0">
              <h3 className="truncate font-bold leading-tight">{p.business_name}</h3>
              <p className="truncate text-sm text-muted">{p.headline || p.category_name}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <TrustBadge level={p.trust_level} compact />
            {p.rating_count > 0 ? <span className="inline-flex items-center gap-1 text-sm"><Stars value={Number(p.rating_avg)} size="h-3.5 w-3.5" /><span className="font-semibold">{Number(p.rating_avg).toFixed(1)}</span><span className="text-muted">({p.rating_count})</span></span> : <span className="text-xs text-muted">Pas encore d&apos;avis</span>}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-sm">
            <span className="inline-flex min-w-0 items-center gap-1 text-muted"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{[p.quartier, p.zone_name?.replace(/\s*\(.*\)/, "")].filter(Boolean).join(", ") || p.city}</span></span>
            <span className={`shrink-0 text-xs font-semibold ${av.tone}`}>● {av.label}</span>
          </div>
          <p className="mt-2 text-sm font-semibold text-brand">{priceRange(p.price_from, p.price_to, p.price_unit)}</p>
        </div>
      </Link>
    </article>
  );
}

export function ProviderGridSkeleton({ n = 6 }: { n?: number }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: n }).map((_, i) => <div key={i} className="card overflow-hidden"><div className="skeleton aspect-[4/3]" /><div className="space-y-3 p-4"><div className="skeleton h-4 w-2/3 rounded" /><div className="skeleton h-3 w-1/2 rounded" /></div></div>)}</div>;
}
