import { Logo } from "@/components/Logo";
import { appUrl } from "@/lib/apps";

export default function ProFooter() {
  const L = ({ p, children }: { p: string; children: React.ReactNode }) => <li><a href={appUrl("client", p)} className="transition hover:text-white">{children}</a></li>;
  return (
    <footer className="mt-24 border-t border-line bg-night text-white">
      <div className="container-x grid gap-10 py-12 md:grid-cols-3">
        <div><Logo sub="PRO" className="[&_span]:!text-white [&_span.text-brand]:!text-[#f9c80e]" /><p className="mt-4 text-sm text-white/70">Ensemble, connectons nos talents, bâtissons notre avenir.</p></div>
        <div><h2 className="text-sm font-semibold">Aide</h2><ul className="mt-4 space-y-2.5 text-sm text-white/70"><L p="/comment-ca-marche">Comment ça marche</L><L p="/securite">Centre de sécurité</L><L p="/faq">FAQ</L><L p="/contact">Contact</L></ul></div>
        <div><h2 className="text-sm font-semibold">Légal</h2><ul className="mt-4 space-y-2.5 text-sm text-white/70"><L p="/mentions-legales">Mentions légales</L><L p="/conditions">Conditions d&apos;utilisation</L><L p="/confidentialite">Confidentialité</L></ul></div>
      </div>
      <div className="border-t border-white/10"><p className="container-x py-5 text-xs text-white/60">© {new Date().getFullYear()} CONGO CONNECT. La plateforme met en relation clients et professionnels et ne garantit pas les prestations.</p></div>
    </footer>
  );
}
