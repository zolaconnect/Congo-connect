"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, User } from "lucide-react";

/** Navigation basse des téléphones : les 4 destinations utiles, accessibles au pouce. */
export default function BottomNav({ accountHref, accountLabel }: { accountHref: string; accountLabel: string }) {
  const path = usePathname();
  const items = [
    { href: "/", label: "Accueil", Icon: Home }, { href: "/recherche", label: "Recherche", Icon: Search },
    { href: "/categories", label: "Métiers", Icon: LayoutGrid }, { href: accountHref, label: accountLabel, Icon: User },
  ];
  const active = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/") || (h !== accountHref ? false : path.startsWith("/espace-client")));
  return (
    <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, Icon }) => (
          <li key={label}><Link href={href} aria-current={active(href) ? "page" : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active(href) ? "text-ink" : "text-muted"}`}>
            <Icon className="h-6 w-6" strokeWidth={active(href) ? 2.4 : 1.8} />{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
