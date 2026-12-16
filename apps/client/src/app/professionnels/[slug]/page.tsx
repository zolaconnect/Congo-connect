import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import type { Metadata } from "next";
import { Clock, Flag, Heart, MapPin, MessageCircle, Send, ShieldAlert, Smartphone, Wrench } from "lucide-react";
import TradeImage from "@/components/TradeImage";
import RemoteImage from "@/components/RemoteImage";
import TrustBadge from "@/components/TrustBadge";
import { Stars } from "@/components/Stars";
import { getProviderPage, getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { visitorKey } from "@/lib/rate-limit";
import { AVAILABILITY, dateFr, initials, priceRange, TRUST } from "@/lib/format";
import { publicImageUrl, SITE_URL } from "@/lib/supabase/env";
import { toggleFavorite } from "@/lib/actions/common";
import { appUrl } from "@/lib/apps";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params; const d = await getProviderPage(slug);
  if (!d) return { title: "Professionnel introuvable", robots: { index: false } };
  const p = d.provider; const img = publicImageUrl(d.portfolio[0]?.image_path) ?? (p.category_image ? `/images/congo-connect/${p.category_image}` : undefined);
  return { title: `${p.business_name} — ${p.category_name ?? "Professionnel"} à ${p.city ?? "Brazzaville"}`, description: (p.headline || p.bio).slice(0, 155), alternates: { canonical: `/professionnels/${slug}` }, openGraph: { images: img ? [img] : undefined } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [d, session] = await Promise.all([getProviderPage(slug), getSession()]);
  if (!d) notFound();
  const { provider: p, services, portfolio, reviews } = d;

  // Statistique de consultation anonymisée (hash salé), exécutée après l'envoi de la réponse.
  const key = await visitorKey();
  after(async () => { try { await createAdminClient()?.rpc("record_profile_view", { p_provider: p.id, p_key: key }); } catch {} });

  const siteCfg = await getSiteConfig(); const favOn = feature(siteCfg, "feature_favorites"); const reqOn = feature(siteCfg, "feature_requests");
  let isFav = false;
  if (session?.profile.role === "customer") {
    const sb = await createClient();
    const { data } = await sb.from("favorites").select("provider_id").eq("customer_id", session.userId).eq("provider_id", p.id).maybeSingle(); isFav = !!data;
  }
  const av = AVAILABILITY[p.availability];
  const isOwner = session?.profile.role === "provider" && (await (async () => { const sb = await createClient(); const { data } = await sb.from("providers").select("id").eq("user_id", session.userId).maybeSingle(); return data?.id === p.id; })());
  const favAction = toggleFavorite.bind(null, p.id, slug);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "ProfessionalService", name: p.business_name, description: p.headline || p.bio.slice(0, 200),
    url: `${SITE_URL}/professionnels/${slug}`, areaServed: p.zone_name ?? p.city ?? "Brazzaville", priceRange: priceRange(p.price_from, p.price_to, p.price_unit),
    ...(p.rating_count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(p.rating_avg), reviewCount: p.rating_count } } : {}),
    address: { "@type": "PostalAddress", addressLocality: p.city ?? "Brazzaville", addressCountry: "CG" },   // jamais d'adresse exacte
  };

  return (
    <div className="container-x py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted"><Link href="/categories" className="hover:text-brand">Catégories</Link>{p.category_slug && <> / <Link href={`/categories/${p.category_slug}`} className="hover:text-brand">{p.category_name}</Link></>} / <span className="text-ink">{p.business_name}</span></nav>
      {p.is_demo && <p className="mt-3 rounded-lg border border-warn/50 bg-warn/10 px-3 py-2 text-sm">⚠️ Profil de DÉMONSTRATION créé pour les tests : ce n&apos;est pas un vrai professionnel.</p>}

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <header className="card overflow-hidden">
            {portfolio[0] ? <RemoteImage src={publicImageUrl(portfolio[0].image_path)!} alt={`Réalisation de ${p.business_name}`} ratio="aspect-[16/7]" priority sizes="(min-width:1024px) 60vw, 100vw" />
              : <div className="relative"><TradeImage file={p.category_image} alt={`Illustration du métier : ${p.category_name}`} ratio="aspect-[16/7]" priority hover={false} sizes="(min-width:1024px) 60vw, 100vw" /><span className="absolute bottom-3 left-3 rounded-full bg-night/85 px-3 py-1 text-xs text-white">Image illustrative du métier — pas une photo de ce professionnel</span></div>}
            <div className="p-6">
              <div className="flex flex-wrap items-start gap-4">
                {p.avatar_url ? <img src={p.avatar_url} alt={`Photo de ${p.business_name}`} width={72} height={72} className="h-[72px] w-[72px] rounded-2xl border border-line object-cover" /> : <span aria-hidden className="grid h-[72px] w-[72px] place-items-center rounded-2xl bg-brand/15 text-2xl font-extrabold text-brand">{initials(p.business_name)}</span>}
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{p.business_name}</h1>
                  <p className="text-muted">{p.headline || p.category_name}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3"><TrustBadge level={p.trust_level} verificationLevel={(p as { verification_level?: number }).verification_level} />
                    {p.rating_count > 0 && <span className="inline-flex items-center gap-1.5"><Stars value={Number(p.rating_avg)} /><strong>{Number(p.rating_avg).toFixed(1)}</strong><span className="text-sm text-muted">({p.rating_count} avis)</span></span>}</div>
                </div>
              </div>
              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand" /><dt className="sr-only">Zone</dt><dd>{[p.quartier, p.zone_name].filter(Boolean).join(", ") || p.city} <span className="text-muted">· position exacte non publiée</span></dd></div>
                <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-brand" /><dt className="sr-only">Disponibilité</dt><dd className={`font-semibold ${av.tone}`}>{av.label}</dd></div>
                <div className="flex items-center gap-2"><Wrench className="h-4 w-4 text-brand" /><dt className="sr-only">Tarif</dt><dd className="font-semibold text-brand">{priceRange(p.price_from, p.price_to, p.price_unit)} <span className="font-normal text-muted">(indicatif)</span></dd></div>
                <div className="flex items-center gap-2"><Smartphone className="h-4 w-4 text-brand" /><dt className="sr-only">Téléphone</dt><dd>Contact WhatsApp (numéro non vérifié)</dd></div>
              </dl>
            </div>
          </header>

          <section className="card p-6" aria-labelledby="about"><h2 id="about" className="text-lg font-bold">Présentation</h2><p className="mt-3 whitespace-pre-line text-muted">{p.bio}</p>
            {p.skills.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{p.skills.map((s) => <li key={s} className="chip">{s}</li>)}</ul>}</section>

          {services.length > 0 && <section className="card p-6" aria-labelledby="svc"><h2 id="svc" className="text-lg font-bold">Services proposés</h2>
            <ul className="mt-4 divide-y divide-line">{services.map((s) => <li key={s.id} className="flex flex-wrap items-start justify-between gap-2 py-3"><div><h3 className="font-semibold">{s.title}</h3>{s.description && <p className="text-sm text-muted">{s.description}</p>}</div><span className="text-sm font-semibold text-brand">{priceRange(s.price_from, s.price_to, s.price_unit)}</span></li>)}</ul></section>}

          <section aria-labelledby="port"><h2 id="port" className="text-lg font-bold">Réalisations</h2>
            {portfolio.length ? <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{portfolio.map((it) => <li key={it.id} className="card overflow-hidden"><RemoteImage src={publicImageUrl(it.image_path)!} alt={it.caption ?? `Réalisation de ${p.business_name}`} sizes="(min-width:1024px) 20vw, 45vw" />{it.caption && <p className="p-2 text-xs text-muted">{it.caption}</p>}</li>)}</ul>
              : <p className="card mt-4 p-5 text-sm text-muted">Ce professionnel n&apos;a pas encore publié de photos de ses réalisations.</p>}</section>

          <section aria-labelledby="rev"><h2 id="rev" className="text-lg font-bold">Avis authentifiés <span className="text-sm font-normal text-muted">· {p.documented_count} prestation{p.documented_count > 1 ? "s" : ""} documentée{p.documented_count > 1 ? "s" : ""}</span></h2>
            {reviews.length ? <ul className="mt-4 space-y-3">{reviews.map((r) => <li key={r.id} className="card p-5"><div className="flex items-center justify-between gap-3"><span className="font-semibold">{r.reviewer_display}</span><Stars value={r.rating} /></div>{r.comment && <p className="mt-2 text-sm text-muted">{r.comment}</p>}<p className="mt-2 text-xs text-muted">{dateFr(r.created_at)} · Prestation enregistrée sur la plateforme</p></li>)}</ul>
              : <p className="card mt-4 p-5 text-sm text-muted">Aucun avis pour le moment. Seuls les clients dont la demande a été terminée sur CONGO CONNECT peuvent noter.</p>}</section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 p-5">
            {isOwner ? <Link href={appUrl("pro", "/espace-prestataire/profil")} className="btn-primary w-full">Modifier mon profil</Link> : (<>
              <a href={`/api/contact/whatsapp/${p.id}`} rel="nofollow" className="btn w-full bg-[#25D366] text-[#052e16] hover:brightness-105"><MessageCircle className="h-5 w-5" />Contacter sur WhatsApp</a>
              {reqOn && <Link href={`/espace-client/demandes/nouvelle?pro=${p.slug}`} className="btn-primary w-full"><Send className="h-4 w-4" />Envoyer une demande</Link>}
              <div className="grid grid-cols-2 gap-2">
                {!favOn ? null : session?.profile.role === "customer" ? <form action={favAction}><button className="btn-outline w-full" aria-pressed={isFav}><Heart className={`h-4 w-4 ${isFav ? "fill-danger text-danger" : ""}`} />{isFav ? "Favori" : "Favoris"}</button></form> : <Link href={`/connexion?next=/professionnels/${p.slug}`} className="btn-outline"><Heart className="h-4 w-4" />Favoris</Link>}
                <Link href={`/signaler?type=provider&id=${p.id}&nom=${encodeURIComponent(p.business_name)}`} className="btn-outline"><Flag className="h-4 w-4" />Signaler</Link>
              </div></>)}
            {!session && <p className="text-xs text-muted">Connectez-vous pour contacter ce professionnel : cela protège tout le monde.</p>}
          </div>
          <div className="card p-5 text-sm"><h2 className="flex items-center gap-2 font-bold"><ShieldAlert className="h-4 w-4 text-brand" />{TRUST[p.trust_level].label}</h2><p className="mt-2 text-muted">{TRUST[p.trust_level].desc}</p>
            <p className="mt-3 text-xs text-muted">Le badge confirme uniquement les contrôles réellement effectués ; ce n&apos;est pas une garantie absolue. Ne payez jamais l&apos;intégralité à l&apos;avance à un inconnu.</p></div>
        </aside>
      </div>
    </div>
  );
}
