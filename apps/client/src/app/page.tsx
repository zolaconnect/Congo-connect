import Link from "next/link";
import { ArrowRight, BadgeCheck, Lock, Star } from "lucide-react";
import HeroSearch from "@/components/HeroSearch";
import SetupNotice from "@/components/SetupNotice";
import { getCategoryTree, getFaqs, getZones } from "@/lib/data";
import { appUrl } from "@/lib/apps";

export const revalidate = 60;

/** Accueil volontairement minimal : l'essentiel (recherche) d'abord, le détail n'apparaît qu'après une recherche. */
export default async function Home() {
  const [tree, zones, faqs] = await Promise.all([getCategoryTree(), getZones(), getFaqs()]);
  return (
    <>
      <SetupNotice />
      <section className="hero-bg">
        <div className="container-x py-16 text-center lg:py-24">
          <div className="flag-line mx-auto" aria-hidden />
          <h1 className="h-display mx-auto mt-6 max-w-3xl">Le bon professionnel, <span className="serif-accent">près de chez vous</span>.</h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted">Trouvez un artisan ou un prestataire à Brazzaville, contactez-le directement et choisissez en confiance.</p>
          <div className="mx-auto mt-9 max-w-3xl"><HeroSearch roots={tree.roots} zones={zones} /></div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm text-muted">
            <li className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-accent" />Identité vérifiée manuellement</li>
            <li className="inline-flex items-center gap-2"><Star className="h-4 w-4 text-accent" />Avis liés à de vraies demandes</li>
            <li className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-accent" />Documents jamais publics</li>
          </ul>
        </div>
      </section>

      <section className="container-x py-14" aria-labelledby="pro">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-night p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl"><h2 id="pro" className="text-2xl font-bold tracking-tight">Vous exercez un métier de proximité ?</h2><p className="mt-2 text-white/70">Créez votre profil gratuitement. Le badge « vérifié » ne s’achète jamais : il repose sur le contrôle de vos documents.</p></div>
          <Link href={appUrl("pro", "/inscription")} className="btn shrink-0 bg-accent text-night hover:brightness-110">Créer mon profil<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="container-x pb-16" aria-labelledby="faq">
          <h2 id="faq" className="h-section">Questions fréquentes</h2>
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
            {faqs.slice(0, 4).map((f) => (
              <details key={f.id} className="group p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.question}<span className="text-gold transition group-open:rotate-45" aria-hidden>+</span></summary><p className="mt-3 text-sm text-muted">{f.answer}</p></details>
            ))}
          </div>
          <p className="mt-4 text-sm"><Link href="/faq" className="text-brand underline">Voir toute la FAQ</Link></p>
        </section>
      )}
    </>
  );
}
