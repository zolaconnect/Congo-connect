import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getPublicSettings, subscriptionsEnabled } from "@/lib/data";
import { appUrl } from "@/lib/apps";

export default async function Footer() {
  const [s, subs] = await Promise.all([getPublicSettings(), subscriptionsEnabled()]);
  const socials = [{ k: "facebook_url", n: "Facebook" }, { k: "instagram_url", n: "Instagram" }, { k: "tiktok_url", n: "TikTok" }].filter((x) => s[x.k]);
  return (
    <footer className="mt-24 border-t border-line bg-night text-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo className="[&_span]:!text-white [&_span.text-brand]:!text-[#f9c80e]" />
          <p className="mt-4 text-sm text-white/70">Ensemble, connectons nos talents, bâtissons notre avenir.</p>
          <p className="mt-3 text-xs text-white/50">Congo-Brazzaville · Fuseau Africa/Brazzaville · Prix en FCFA</p>
        </div>
        <FooterCol title="Plateforme" items={[["/categories", "Catégories"], ["/recherche", "Rechercher un pro"], ["/comment-ca-marche", "Comment ça marche"], ...(subs ? [["/tarifs", "Tarifs"] as [string, string]] : []), [appUrl("pro", "/"), "Vous êtes professionnel(le) ?"]]} />
        <FooterCol title="Confiance" items={[["/securite", "Centre de sécurité"], ["/signaler", "Signaler un problème"], ["/faq", "FAQ"], ["/contact", "Contact"]]} />
        <FooterCol title="Légal" items={[["/mentions-legales", "Mentions légales"], ["/conditions", "Conditions d'utilisation"], ["/confidentialite", "Confidentialité"]]} />
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-start justify-between gap-3 py-5 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CONGO CONNECT. CONGO CONNECT met en relation clients et professionnels et ne garantit pas les prestations : restez vigilant.</p>
          <div className="flex gap-4">{socials.length ? socials.map((x) => <a key={x.k} href={s[x.k]} rel="noopener noreferrer nofollow" target="_blank" className="hover:text-white">{x.n}</a>) : <span>Réseaux sociaux : bientôt</span>}</div>
        </div>
      </div>
    </footer>
  );
}
function FooterCol({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div><h2 className="text-sm font-semibold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5 text-sm text-white/70">{items.map(([h, l]) => <li key={h}><Link href={h} className="transition hover:text-white">{l}</Link></li>)}</ul></div>
  );
}
