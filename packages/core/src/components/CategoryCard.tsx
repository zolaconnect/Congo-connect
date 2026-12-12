import Link from "next/link";
import { ArrowRight } from "lucide-react";
import TradeImage from "./TradeImage";
import { CategoryIcon } from "./icons";
import type { Category } from "@/lib/categories";

/** Carte catégorie/métier : image paysage individuelle, coins arrondis, ombre légère, survol fluide. */
export default function CategoryCard({ c, priority = false, showCount = true }: { c: Category; priority?: boolean; showCount?: boolean }) {
  return (
    <Link href={`/categories/${c.slug}`} className="group card block overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-brand/60">
      <TradeImage file={c.image} alt={`${c.name} — illustration du métier`} priority={priority} />
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><CategoryIcon name={c.icon} className="h-5 w-5" /></span>
          <div className="min-w-0"><h3 className="truncate font-bold">{c.name}</h3>
            {showCount && c.provider_count != null && <p className="text-xs text-muted">{c.provider_count > 0 ? `${c.provider_count} professionnel${c.provider_count > 1 ? "s" : ""}` : "Bientôt des professionnels"}</p>}</div>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-brand" />
      </div>
    </Link>
  );
}
