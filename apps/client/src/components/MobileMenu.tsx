"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function MobileMenu({ links, space, loggedIn, canSignup = true, labels, logoutAction, proUrl }: { proUrl: string; links: { href: string; label: string }[]; space: string | null; loggedIn: boolean; canSignup?: boolean; labels: Record<string, string>; logoutAction: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" className="btn-ghost btn-sm !min-h-10 !w-10 !rounded-full !px-0" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setOpen(!open)}>
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div id="mobile-nav" className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-surface p-4 shadow-xl">
          <nav className="flex flex-col gap-1" aria-label="Menu mobile">
            {links.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-3 py-3 text-base font-medium hover:bg-surface2">{l.label}</Link>)}
          </nav>
          <a href={proUrl} className="mt-1 block rounded-lg bg-surface2 px-3 py-3 text-base font-semibold">Espace professionnel</a>
          <div className="mt-3 grid gap-2 border-t border-line pt-3">
            {loggedIn ? (
              <>
                <Link href={space!} className="btn-primary">{labels.space}</Link>
                <form action={logoutAction}><button className="btn-outline w-full">{labels.logout}</button></form>
              </>
            ) : (
              <>{canSignup && <Link href="/inscription" className="btn-primary">{labels.signup}</Link>}<Link href="/connexion" className="btn-outline">{labels.login}</Link></>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
