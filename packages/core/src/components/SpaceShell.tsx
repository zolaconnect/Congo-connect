import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Mise en page des espaces privés : barre latérale (bureau) / défilement horizontal (mobile). */
export default function SpaceShell({ title, subtitle, nav, children }: { title: string; subtitle?: string; nav: NavItem[]; children: React.ReactNode }) {
  return (
    <div className="container-x py-8">
      <div className="mb-6"><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>{subtitle && <p className="text-muted">{subtitle}</p>}</div>
      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        <nav aria-label={`Navigation ${title}`} className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {nav.map((n) => <Link key={n.href} href={n.href} className="inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted transition hover:bg-surface2 hover:text-ink"><n.icon className="h-4 w-4" />{n.label}</Link>)}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
