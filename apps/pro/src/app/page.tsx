import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, ClipboardList, MapPin, MessageCircle, ShieldCheck, Star, UserPlus } from "lucide-react";
import SetupNotice from "@/components/SetupNotice";
import TradeImage from "@/components/TradeImage";
import { getFaqs, getPlans, getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
import { fcfa } from "@/lib/format";
import { TRADE_IMAGES } from "@/lib/images";
import { appUrl } from "@/lib/apps";
import { getSession, homePathFor } from "@/lib/auth";

export const revalidate = 60;

const BENEFITS = [
  { i: MapPin, t: "Soyez trouvé près de chez vous", d: "Les clients cherchent par métier, quartier et disponibilité. Votre profil apparaît quand on a besoin de vous." },
  { i: BadgeCheck, t: "Prouvez votre sérieux", d: "Faites vérifier votre profil sur trois niveaux : le badge rassure les clients et il ne s'achète jamais." },
  { i: MessageCircle, t: "Des demandes qualifiées", d: "Recevez des demandes décrites avec photos et budget, répondez par une proposition ou directement sur WhatsApp." },
  { i: Star, t: "Une réputation qui compte", d: "Seuls les clients dont la prestation a été terminée peuvent vous noter. Vos bons avis ne peuvent pas être fabriqués par vos concurrents." },
];
const LEVELS = [
  { t: "Identité", d: "Carte nationale d'identité, passeport, permis de conduire ou NUI." },
  { t: "Activité", d: "Registre de commerce ou tout autre document légal justifiant votre activité." },
  { t: "Selfie", d: "Un selfie pour confirmer que vous êtes bien le titulaire des documents." },
];
const STEPS = [
  { i: UserPlus, t: "Créez votre profil", d: "Gratuit, en quelques minutes : métier, zone, tarifs indicatifs, présentation." },
  { i: ClipboardList, t: "Complétez-le", d: "Services, photos de vos réalisations, numéro WhatsApp, disponibilité." },
  { i: ShieldCheck, t: "Faites-le vérifier", d: "Trois niveaux de contrôle manuel : identité, document légal, selfie. Vos documents restent privés." },
  { i: MessageCircle, t: "Recevez des demandes", d: "Les clients vous contactent ; vous répondez, vous convenez du prix, vous êtes payé directement." },
];

export default async function Page() {
  const [plans, session, cfg, faqs] = await Promise.all([getPlans(), getSession(), getSiteConfig(), getFaqs("pro")]);
  const subs = feature(cfg, "subscriptions_enabled"); const canSignup = feature(cfg, "feature_provider_signup");
  const space = session ? homePathFor(session.profile.role) : null;
  return (
    <>
      <SetupNotice />
      <section className="hero-bg relative overflow-hidden">
        <div className="container-x grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_.9fr] lg:py-20">
          <div>
            <span className="chip">Espace professionnels · Brazzaville</span>
            <h1 className="h-display mt-5">Vos clients vous cherchent. Soyez trouvé.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">Plombier, électricien, coiffeuse, informaticien, couturière… Présentez vos services gratuitement, faites vérifier votre identité et recevez des demandes de clients de votre quartier.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {session && space ? <a href={space} className="btn-primary">Aller à mon espace<ArrowRight className="h-4 w-4" /></a> : canSignup ? <Link href="/inscription" className="btn-primary">Créer mon profil gratuit<ArrowRight className="h-4 w-4" /></Link> : null}
              {!session && <Link href="/connexion" className="btn-outline">J&apos;ai déjà un compte</Link>}
            </div>
            <p className="mt-4 text-sm text-muted">Vous cherchez un professionnel ? <a href={appUrl("client", "/")} className="font-semibold underline underline-offset-4">Allez sur CONGO CONNECT</a></p>
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:max-w-lg">
            <div className="col-span-2 overflow-hidden rounded-xl"><TradeImage file={TRADE_IMAGES.electricite} alt="Électricien au travail" ratio="aspect-[16/10]" priority sizes="(min-width:1024px) 40vw, 90vw" /></div>
            <div className="overflow-hidden rounded-xl"><TradeImage file={TRADE_IMAGES.coiffure} alt="Coiffeur au travail" ratio="aspect-[4/3]" sizes="(min-width:1024px) 20vw, 45vw" priority /></div>
            <div className="overflow-hidden rounded-xl"><TradeImage file={TRADE_IMAGES.mecanique} alt="Mécanicien au travail" ratio="aspect-[4/3]" sizes="(min-width:1024px) 20vw, 45vw" priority /></div>
          </div>
        </div>
      </section>

      <section id="avantages" className="container-x py-16" aria-labelledby="av">
        <h2 id="av" className="h-section">Un professionnel sérieux devrait se faire remarquer.</h2>
        <p className="mt-2 max-w-2xl text-muted">Aujourd&apos;hui, tout passe par le bouche-à-oreille : les bons professionnels sont noyés parmi les autres. CONGO CONNECT vous donne de la visibilité et des preuves de confiance.</p>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b) => <li key={b.t} className="rounded-xl bg-surface2 p-6"><b.i className="h-6 w-6" /><h3 className="mt-3 font-bold">{b.t}</h3><p className="mt-1 text-sm text-muted">{b.d}</p></li>)}
        </ul>
      </section>

      <section id="etapes" className="bg-surface2 py-16" aria-labelledby="et">
        <div className="container-x">
          <h2 id="et" className="h-section text-center">Comment ça marche</h2>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => <li key={s.t} className="rounded-xl bg-surface p-6"><div className="grid h-10 w-10 place-items-center rounded-full bg-brand font-bold text-brandink">{i + 1}</div><h3 className="mt-3 font-bold">{s.t}</h3><p className="mt-1 text-sm text-muted">{s.d}</p></li>)}
          </ol>
        </div>
      </section>

      <section id="verification" className="container-x py-16" aria-labelledby="ve">
        <h2 id="ve" className="h-section">Trois niveaux de vérification</h2>
        <p className="mt-2 max-w-2xl text-muted">Chaque niveau est examiné manuellement par notre équipe. Plus votre niveau est élevé, plus les clients vous font confiance.</p>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {LEVELS.map((l, i) => <li key={l.t} className="rounded-xl border border-line p-6"><p className="text-sm font-semibold text-muted">Niveau {i + 1}</p><h3 className="mt-1 text-lg font-bold">{l.t}</h3><p className="mt-2 text-sm text-muted">{l.d}</p></li>)}
        </ol>
      </section>

      {subs && (
      <section id="offres" className="container-x py-16" aria-labelledby="of">
        <h2 id="of" className="h-section">Offres</h2>
        <p className="mt-2 max-w-2xl text-muted">Commencez gratuitement. Les options payantes augmentent votre visibilité, <strong>jamais votre badge de confiance</strong>. Paiement par Mobile Money, confirmé par notre équipe.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.code} className={`card flex flex-col p-6 ${p.code === "premium" ? "border-brand ring-2 ring-brand/30" : ""}`}>
              <h3 className="text-xl font-bold">{p.name}</h3>
              <p className="mt-3 text-3xl font-extrabold">{p.price_fcfa === 0 ? "0 FCFA" : <>{p.code === "promotion" ? "dès " : ""}{fcfa(p.price_fcfa)}<span className="text-base font-medium text-muted"> / {p.period === "month" ? "mois" : "semaine"}</span></>}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">{(p.features as string[]).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{f}</li>)}</ul>
              <Link href="/inscription" className={`mt-6 ${p.code === "premium" ? "btn-primary" : "btn-outline"}`}>{p.price_fcfa === 0 ? "Commencer gratuitement" : "Créer mon profil puis souscrire"}</Link>
            </div>
          ))}
        </div>
      </section>
      )}
      {faqs.length > 0 && (
        <section id="faq" className="container-x py-16" aria-labelledby="fq">
          <h2 id="fq" className="h-section">Questions fréquentes</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faqs.map((f) => <details key={f.id} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">{f.question}<span className="text-2xl font-light transition group-open:rotate-45" aria-hidden>+</span></summary><p className="mt-3 text-muted">{f.answer}</p></details>)}
          </div>
        </section>
      )}
    </>
  );
}
