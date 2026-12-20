import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import { getPlans, getCategoryTree, getSiteConfig, subscriptionsEnabled } from "@/lib/data";
import { PremiumForm, PromotionForm } from "@/components/SubscriptionForms";
import { text } from "@/lib/features";
import { dateFr, fcfa } from "@/lib/format";
import { redirect, notFound } from "next/navigation";
export const metadata = { title: "Abonnement" };
const PS: Record<string, string> = { pending: "En attente de confirmation", confirmed: "Confirmé", rejected: "Refusé" };
export default async function Page() {
  const s = await requireRole(["provider"]); if (!(await subscriptionsEnabled())) notFound(); const p = await getMyProvider(s.userId); if (!p) redirect("/"); const sb = await createClient();
  const cfg = await getSiteConfig();
  const [plans, { flat }, { data: subs }, { data: pays }, { data: promos }, { data: services }] = await Promise.all([
    getPlans(), getCategoryTree(),
    sb.from("subscriptions").select("*").eq("provider_id", p.id).eq("status", "active").gt("expires_at", new Date().toISOString()).order("expires_at", { ascending: false }),
    sb.from("payments").select("*").eq("provider_id", p.id).order("created_at", { ascending: false }),
    sb.from("promotions").select("*").eq("provider_id", p.id).order("created_at", { ascending: false }),
    sb.from("services").select("id,title").eq("provider_id", p.id),
  ]);
  const premium = plans.find((x) => x.code === "premium")!; const promo = plans.find((x) => x.code === "promotion")!;
  const active = subs?.[0];
  return (
    <div className="space-y-6">
      <section className="card p-6"><h2 className="text-lg font-bold">Mon offre</h2><p className="mt-2">{active ? <>Premium actif jusqu&apos;au <strong>{dateFr(active.expires_at)}</strong>.</> : <>Offre <strong>Gratuit</strong>.</>}</p><p className="mt-2 text-sm text-muted">Premium améliore votre visibilité selon des critères publics. Il ne donne jamais le badge « vérifié ».</p></section>
      <section className="card p-6"><h2 className="mb-1 text-lg font-bold">Passer Premium — {fcfa(premium.price_fcfa)} / mois</h2><ul className="mb-4 list-disc pl-5 text-sm text-muted">{(premium.features as string[]).map((f) => <li key={f}>{f}</li>)}</ul><PremiumForm price={premium.price_fcfa} link={text(cfg, "payment_link_premium")} userId={s.userId} /></section>
      <section className="card p-6"><h2 className="mb-1 text-lg font-bold">Promotion — dès {fcfa(promo.price_fcfa)} / semaine</h2><p className="mb-4 text-sm text-muted">Mettez en avant un service dans une catégorie.</p><PromotionForm unit={promo.price_fcfa} categories={flat.filter((c) => c.parent_id).map((c) => ({ id: c.id, name: c.name }))} services={services ?? []} link={text(cfg, "payment_link_promotion")} userId={s.userId} /></section>
      <section className="card overflow-x-auto p-6"><h2 className="mb-3 text-lg font-bold">Paiements et factures</h2>{!pays?.length ? <p className="text-sm text-muted">Aucun paiement enregistré.</p> : <table className="table-x"><thead><tr><th>Date</th><th>Objet</th><th>Montant</th><th>Référence</th><th>Statut</th><th>Facture</th></tr></thead><tbody>{pays.map((x) => <tr key={x.id}><td>{dateFr(x.created_at)}</td><td>{x.purpose === "subscription" ? "Premium (1 mois)" : "Promotion"}</td><td>{fcfa(x.amount_fcfa)}</td><td>{x.provider_reference ?? "—"}</td><td>{PS[x.status]}{x.status === "rejected" && x.note ? ` — ${x.note}` : ""}</td><td>{x.invoice_number ?? "—"}</td></tr>)}</tbody></table>}</section>
      {promos?.length ? <section className="card overflow-x-auto p-6"><h2 className="mb-3 text-lg font-bold">Mes promotions</h2><table className="table-x"><thead><tr><th>Durée</th><th>Prix</th><th>Statut</th><th>Période</th></tr></thead><tbody>{promos.map((x) => <tr key={x.id}><td>{x.weeks} sem.</td><td>{fcfa(x.price_fcfa)}</td><td>{x.status}</td><td>{x.starts_at ? `${dateFr(x.starts_at)} → ${dateFr(x.ends_at)}` : "—"}</td></tr>)}</tbody></table></section> : null}
    </div>
  );
}
