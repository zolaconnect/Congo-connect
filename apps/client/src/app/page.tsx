import Link from "next/link";
import { ArrowRight, BadgeCheck, Lock, MessageCircle } from "lucide-react";
import HeroSearch from "@/components/HeroSearch";
import SetupNotice from "@/components/SetupNotice";
import { CategoryIcon } from "@/components/icons";
import { getCategoryTree, getFaqs, getSiteConfig, getZones } from "@/lib/data";
import { feature, text } from "@/lib/features";
import { appUrl } from "@/lib/apps";

export const revalidate = 60;

const STEPS = [
  { n: "1", t: "Cherchez", d: "Choisissez un service et votre arrondissement." },
  { n: "2", t: "Comparez", d: "Consultez les profils, les réalisations et les avis." },
  { n: "3", t: "Contactez", d: "Échangez directement avec le professionnel. Vous le payez vous-même, sans commission." },
];

export default async function Home() {
  const [tree, zones, faqs, cfg] = await Promise.all([getCategoryTree(), getZones(), getFaqs(), getSiteConfig()]);
  const tiles = tree.roots.filter((c) => !c.parent_slug && !c.parent_id).slice(0, 8);
  return (
    <>
      <SetupNotice />
      <section>
        <div className="container-x pb-10 pt-10 sm:pt-16 lg:pb-14">
          <h1 className="h-display max-w-3xl">{text(cfg, "hero_title")}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{text(cfg, "hero_subtitle")}</p>
          <div className="mt-8 max-w-4xl"><HeroSearch roots={tree.roots} zones={zones} /></div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
            <li className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-ink" />Identité contrôlée à la main</li>
            <li className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4 text-ink" />Contact direct, sans commission</li>
            <li className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-ink" />Documents jamais publics</li>
          </ul>
        </div>
      </section>

      {feature(cfg, "feature_home_categories") && tiles.length > 0 && (
        <section className="container-x py-8" aria-labelledby="metiers">
          <div className="flex items-end justify-between"><h2 id="metiers" className="h-section">Services populaires</h2><Link href="/categories" className="text-sm font-semibold underline underline-offset-4">Tout voir</Link></div>
          <ul className="mt-6 grid grid-cols-4 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
            {tiles.map((c) => (
              <li key={c.slug}><Link href={`/categories/${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-surface2 transition group-hover:bg-line sm:h-20 sm:w-20"><CategoryIcon name={c.icon} className="h-7 w-7 sm:h-8 sm:w-8" /></span>
                <span className="text-xs font-semibold leading-tight sm:text-sm">{c.name}</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-x py-12" aria-labelledby="etapes">
        <h2 id="etapes" className="h-section">Comment ça marche</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-4 sm:block"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-lg font-bold text-brandink">{s.n}</span>
              <div className="sm:mt-4"><h3 className="text-lg font-bold">{s.t}</h3><p className="mt-1 text-muted">{s.d}</p></div></li>
          ))}
        </ol>
      </section>

      {feature(cfg, "feature_provider_signup") && (
        <section className="container-x py-6" aria-labelledby="pro">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-black p-8 text-white sm:flex-row sm:items-center sm:p-12">
            <div className="max-w-xl"><h2 id="pro" className="text-3xl font-bold tracking-tight">Vous êtes professionnel(le) ?</h2><p className="mt-3 text-white/70">Créez votre profil gratuitement et recevez des demandes de clients près de chez vous. Le badge « vérifié » ne s&apos;achète jamais.</p></div>
            <Link href={appUrl("pro", "/inscription")} className="btn shrink-0 bg-white text-black hover:opacity-90">Créer mon profil<ArrowRight className="h-4 w-4" /></Link>
          </div>
        </section>
      )}

      {feature(cfg, "feature_home_faq") && faqs.length > 0 && (
        <section className="container-x py-12" aria-labelledby="faq">
          <h2 id="faq" className="h-section">Questions fréquentes</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.slice(0, 4).map((f) => (
              <details key={f.id} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{f.question}<span className="text-2xl font-light transition group-open:rotate-45" aria-hidden>+</span></summary><p className="mt-3 text-muted">{f.answer}</p></details>
            ))}
          </div>
          <p className="mt-5 text-sm"><Link href="/faq" className="font-semibold underline underline-offset-4">Voir toute la FAQ</Link></p>
        </section>
      )}
    </>
  );
}
