import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession, homePathFor } from "@/lib/auth";
import { appUrl } from "@/lib/apps";
import { logout } from "@/lib/actions/auth";
import { countUnread, subscriptionsEnabled } from "@/lib/data";

export default async function ProHeader() {
  const session = await getSession();
  const unread = session ? await countUnread(session.userId) : 0;
  const mine = session?.profile.role === "provider";
  const subs = await subscriptionsEnabled();
  return (
    <header className="glass sticky top-0 z-40 border-b border-line">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo sub="PRO" />
        <nav aria-label="Navigation Pro" className="hidden items-center gap-1 md:flex">
          <Link href="/#avantages" className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface2 hover:text-ink">Avantages</Link>
          <Link href="/#etapes" className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface2 hover:text-ink">Comment ça marche</Link>
          {subs && <Link href="/#offres" className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-surface2 hover:text-ink">Offres</Link>}
          <a href={appUrl("client", "/")} className="rounded-lg px-3 py-2 text-sm font-semibold text-brand hover:bg-brand/10">Vous cherchez un professionnel ?</a>
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {session && mine ? (
            <>
              <Link href="/espace-prestataire/notifications" className="btn-ghost btn-sm relative !min-h-10 !w-10 !px-0" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`}>
                <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
              </Link>
              <Link href="/espace-prestataire" className="btn-primary btn-sm">Mon espace</Link>
              <form action={logout}><button className="btn-ghost btn-sm !min-h-10 !w-10 !px-0" aria-label="Se déconnecter"><LogOut className="h-5 w-5" /></button></form>
            </>
          ) : session ? (
            <a href={homePathFor(session.profile.role)} className="btn-primary btn-sm">Mon espace</a>
          ) : (
            <>
              <Link href="/connexion" className="btn-ghost btn-sm">Connexion</Link>
              <Link href="/inscription" className="btn-primary btn-sm">Créer mon profil</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
