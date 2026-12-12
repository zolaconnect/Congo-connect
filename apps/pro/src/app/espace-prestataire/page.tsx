import Link from "next/link";
import { CheckCircle2, Circle, Eye, MessageCircle, Send, Star } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import TrustBadge from "@/components/TrustBadge";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { setListing } from "@/lib/actions/provider";
import { redirect } from "next/navigation";
import { appUrl } from "@/lib/apps";

export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/");
  const sb = await createClient(); const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const [views, contacts, reqs, props, svc, gal] = await Promise.all([
    sb.from("profile_views").select("id", { count: "exact", head: true }).eq("provider_id", p.id).gte("day", since),
    sb.from("contact_events").select("id", { count: "exact", head: true }).eq("provider_id", p.id).gte("created_at", since),
    sb.from("service_requests").select("id", { count: "exact", head: true }).eq("status", "open"),
    sb.from("proposals").select("id,status").eq("provider_id", p.id),
    sb.from("services").select("id", { count: "exact", head: true }).eq("provider_id", p.id),
    sb.from("portfolio_items").select("id", { count: "exact", head: true }).eq("provider_id", p.id),
  ]);
  const accepted = (props.data ?? []).filter((x) => x.status === "accepted").length;
  const checklist = [
    { ok: p.bio.length >= 30, t: "Présentation (30 caractères min.)", h: "/espace-prestataire/profil" }, { ok: !!p.category_id, t: "Catégorie professionnelle", h: "/espace-prestataire/profil" },
    { ok: !!p.zone_id, t: "Zone d'intervention", h: "/espace-prestataire/profil" }, { ok: !!p.whatsapp, t: "Numéro WhatsApp", h: "/espace-prestataire/profil" },
    { ok: (svc.count ?? 0) > 0, t: "Au moins un service", h: "/espace-prestataire/services" }, { ok: (gal.count ?? 0) > 0, t: "Photos de réalisations", h: "/espace-prestataire/galerie" },
    { ok: !!s.profile.phone_verified_at, t: "Téléphone vérifié (OTP)", h: "/espace-prestataire/verification" }, { ok: p.trust_level !== "registered", t: "Identité vérifiée", h: "/espace-prestataire/verification" },
  ];
  const stats = [{ l: "Consultations (30 j)", v: views.count ?? 0, i: Eye }, { l: "Contacts (30 j)", v: contacts.count ?? 0, i: MessageCircle }, { l: "Demandes ouvertes", v: reqs.count ?? 0, i: Send }, { l: "Propositions acceptées", v: accepted, i: Star }];
  return (
    <div className="space-y-8">
      {p.listing_status === "hidden" && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 p-4 text-danger">Votre profil a été masqué par la modération. Consultez vos notifications ou contactez-nous.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((x) => <div key={x.l} className="card p-5"><x.i className="h-5 w-5 text-brand" /><p className="mt-3 text-3xl font-extrabold">{x.v}</p><p className="text-sm text-muted">{x.l}</p></div>)}</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold">{p.business_name}</h2><p className="mt-1 text-sm text-muted">{p.rating_count > 0 ? `${Number(p.rating_avg).toFixed(1)}/5 · ${p.rating_count} avis` : "Pas encore d'avis"} · {p.documented_count} prestation(s) documentée(s)</p></div><TrustBadge level={p.trust_level} compact /></div>
          <p className="mt-4 text-sm">Statut : <strong>{p.listing_status === "published" ? "Publié" : p.listing_status === "draft" ? "Brouillon (invisible)" : "Masqué"}</strong></p>
          {p.listing_status !== "hidden" && <ActionForm action={setListing} className="mt-3"><input type="hidden" name="publish" value={p.listing_status === "published" ? "0" : "1"} /><SubmitButton className={p.listing_status === "published" ? "btn-outline" : "btn-primary"} confirm={p.listing_status === "published" ? "Dépublier votre profil ?" : undefined}>{p.listing_status === "published" ? "Dépublier" : "Publier mon profil"}</SubmitButton></ActionForm>}
          {p.listing_status === "published" && <a href={appUrl("client", `/professionnels/${p.slug}`)} className="mt-3 inline-block text-sm text-brand underline">Voir ma page publique</a>}</section>
        <section className="card p-6"><h2 className="text-lg font-bold">Compléter mon profil</h2><ul className="mt-3 space-y-2">{checklist.map((c) => <li key={c.t} className="flex items-center gap-2 text-sm">{c.ok ? <CheckCircle2 className="h-4 w-4 text-ok" /> : <Circle className="h-4 w-4 text-muted" />}{c.ok ? <span className="text-muted line-through">{c.t}</span> : <Link href={c.h} className="hover:text-brand">{c.t}</Link>}</li>)}</ul></section>
      </div>
    </div>
  );
}
