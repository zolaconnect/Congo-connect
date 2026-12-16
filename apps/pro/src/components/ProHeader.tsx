import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession, homePathFor } from "@/lib/auth";
import { appUrl } from "@/lib/apps";
import { logout } from "@/lib/actions/auth";
import { countUnread, getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";

export default async function ProHeader() {
  const session = await getSession();
  const unread = session ? await countUnread(session.userId) : 0;
  const mine = session?.profile.role === "provider";
  const cfg = await getSiteConfig(); const subs = feature(cfg, "subscriptions_enabled"); const canSignup = feature(cfg, "feature_provider_signup");
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo sub="PRO" />
        <nav aria-label="Navigation Pro" className="hidden items-center gap-1 md:flex">
          <Link href="/#avantages" className="rounded-full px-4 py-2 text-[15px] font-medium hover:bg-surface2">Avantages</Link>
          <Link href="/#etapes" className="rounded-full px-4 py-2 text-[15px] font-medium hover:bg-surface2">Comment ça marche</Link>
          {subs && <Link href="/#offres" className="rounded-full px-4 py-2 text-[15px] font-medium hover:bg-surface2">Offres</Link>}
          <a href={appUrl("client", "/")} className="rounded-full px-4 py-2 text-[15px] font-medium hover:bg-surface2">Espace client</a>
        </nav>
        <div className="flex items-center gap-1.5">
          {feature(cfg, "feature_theme_toggle") && <ThemeToggle />}
          {session && mine ? (
            <>
              <Link href="/espace-prestataire/notifications" className="btn-ghost btn-sm relative !min-h-10 !w-10 !px-0" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`}>
                <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
              </Link>
              <Link href="/espace-prestataire" className="btn-primary btn-sm !rounded-full">Mon espace</Link>
              <form action={logout}><button className="btn-ghost btn-sm !min-h-10 !w-10 !px-0" aria-label="Se déconnecter"><LogOut className="h-5 w-5" /></button></form>
            </>
          ) : session ? (
            <a href={homePathFor(session.profile.role)} className="btn-primary btn-sm !rounded-full">Mon espace</a>
          ) : (
            <>
              <Link href="/connexion" className="btn-ghost btn-sm !rounded-full">Connexion</Link>
              {canSignup && <Link href="/inscription" className="btn-primary btn-sm !rounded-full">Créer mon profil</Link>}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
