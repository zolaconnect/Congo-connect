import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import MobileMenu from "@/components/MobileMenu";
import { getSession, homePathFor } from "@/lib/auth";
import { appUrl } from "@/lib/apps";
import { getT } from "@/lib/i18n";
import { logout } from "@/lib/actions/auth";
import { countUnread, subscriptionsEnabled } from "@/lib/data";

export default async function Header() {
  const [session, t] = await Promise.all([getSession(), getT()]);
  const unread = session ? await countUnread(session.userId) : 0;
  const subs = await subscriptionsEnabled();
  const links = [
    { href: "/categories", label: t("nav.categories") }, { href: "/recherche", label: t("nav.search") },
    { href: "/comment-ca-marche", label: t("nav.how") },
  ];
  if (subs) links.splice(2, 0, { href: "/tarifs", label: t("nav.pricing") });
  const space = session ? homePathFor(session.profile.role) : null;
  return (
    <header className="glass sticky top-0 z-40 border-b border-line">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface2 hover:text-ink">{l.label}</Link>)}
        </nav>
        <div className="flex items-center gap-1.5">
          <a href={appUrl("pro", "/")} className="hidden whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-brand transition hover:bg-brand/10 xl:inline-flex">Vous êtes un(e) professionnel(le) ?</a>
          <ThemeToggle />
          {session ? (
            <>
              <Link href={`${space}/notifications`} className="btn-ghost btn-sm relative !min-h-10 !w-10 !px-0" aria-label={`Notifications${unread ? ` (${unread} non lues)` : ""}`}>
                <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
              </Link>
              <Link href={space!} className="btn-primary btn-sm hidden sm:inline-flex">{t("nav.space")}</Link>
              <form action={logout} className="hidden sm:block"><button className="btn-ghost btn-sm !min-h-10 !w-10 !px-0" aria-label={t("nav.logout")}><LogOut className="h-5 w-5" /></button></form>
            </>
          ) : (
            <>
              <Link href="/connexion" className="btn-ghost btn-sm hidden sm:inline-flex">{t("nav.login")}</Link>
              <Link href="/inscription" className="btn-primary btn-sm hidden sm:inline-flex">{t("nav.signup")}</Link>
            </>
          )}
          <MobileMenu proUrl={appUrl("pro", "/")} links={links} space={space} loggedIn={!!session} labels={{ login: t("nav.login"), signup: t("nav.signup"), space: t("nav.space"), logout: t("nav.logout") }} logoutAction={logout} />
        </div>
      </div>
    </header>
  );
}
