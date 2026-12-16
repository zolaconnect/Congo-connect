import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
import { appUrl } from "@/lib/apps";

export default async function Footer() {
  const cfg = await getSiteConfig(); const s = cfg.content;
  const socials = [{ k: "facebook_url", n: "Facebook" }, { k: "instagram_url", n: "Instagram" }, { k: "tiktok_url", n: "TikTok" }].filter((x) => s[x.k]);
  return (
    <footer className="mt-20 bg-black pb-24 text-white md:pb-0">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div>
          <Logo className="[&_span]:!text-white" />
          <p className="mt-4 text-sm text-white/70">Trouvez et contactez des professionnels de confiance à Brazzaville.</p>
        </div>
        <FooterCol title="Plateforme" items={[["/categories", "Métiers"], ["/recherche", "Rechercher"], ["/comment-ca-marche", "Comment ça marche"], ...(feature(cfg, "subscriptions_enabled") ? [["/tarifs", "Tarifs"] as [string, string]] : [])]} />
        <FooterCol title="Confiance" items={[["/securite", "Sécurité"], ["/signaler", "Signaler un problème"], ["/faq", "Questions fréquentes"], ["/contact", "Contact"]]} />
        <FooterCol title="Légal" items={[["/mentions-legales", "Mentions légales"], ["/conditions", "Conditions d'utilisation"], ["/confidentialite", "Confidentialité"]]} />
      </div>
      <div className="border-t border-white/15">
        <div className="container-x flex flex-col items-start justify-between gap-3 py-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} CONGO CONNECT · <a href={appUrl("pro", "/")} className="underline-offset-2 hover:underline">Professionnels</a>. Nous mettons en relation clients et professionnels et ne garantissons pas les prestations : restez vigilant.</p>
          {socials.length > 0 && <div className="flex gap-4">{socials.map((x) => <a key={x.k} href={s[x.k]} rel="noopener noreferrer nofollow" target="_blank" className="font-medium text-white/80 hover:text-white">{x.n}</a>)}</div>}
        </div>
      </div>
    </footer>
  );
}
function FooterCol({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div><h2 className="text-sm font-bold text-white">{title}</h2>
      <ul className="mt-4 space-y-3 text-sm text-white/70">{items.map(([h, l]) => <li key={h}><Link href={h} className="transition hover:text-white">{l}</Link></li>)}</ul></div>
  );
}
