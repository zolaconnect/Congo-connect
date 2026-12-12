import Link from "next/link";
import { requireRole, STAFF } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
export const metadata = { title: "Tableau de bord" };

export default async function Page() {
  await requireRole(STAFF, "/admin"); const sb = await createClient();
  const c = (t: string, f?: (q: any) => any) => { const q = sb.from(t).select("id", { count: "exact", head: true }); return (f ? f(q) : q).then((r: { count: number | null }) => r.count ?? 0); };
  const [clients, providers, published, pendingV, requests, openReports, flaggedReviews, pendingPay, appeals, anomalies, suspended] = await Promise.all([
    c("profiles", (q) => q.eq("role", "customer")), c("providers"), c("providers", (q) => q.eq("listing_status", "published")),
    c("verification_requests", (q) => q.in("status", ["pending", "needs_info"])), c("service_requests"),
    c("reports", (q) => q.in("status", ["open", "in_review"])), c("reviews", (q) => q.gt("report_count", 0).eq("status", "published")),
    c("payments", (q) => q.eq("status", "pending")), c("sanctions", (q) => q.eq("appeal_status", "pending")), c("anomaly_flags", (q) => q.eq("status", "open")),
    c("profiles", (q) => q.in("status", ["suspended", "banned"])),
  ]);
  const cards = [
    { l: "Clients", v: clients, h: "/admin/utilisateurs?role=customer" }, { l: "Prestataires", v: providers, h: "/admin/utilisateurs?role=provider" }, { l: "Profils publiés", v: published, h: "/admin/utilisateurs?role=provider" },
    { l: "Demandes publiées", v: requests, h: "/admin/moderation" }, { l: "Vérifications en attente", v: pendingV, h: "/admin/verifications", alert: pendingV > 0 },
    { l: "Signalements ouverts", v: openReports, h: "/admin/signalements", alert: openReports > 0 }, { l: "Avis signalés", v: flaggedReviews, h: "/admin/avis?f=reported", alert: flaggedReviews > 0 },
    { l: "Paiements à confirmer", v: pendingPay, h: "/admin/abonnements", alert: pendingPay > 0 }, { l: "Recours en attente", v: appeals, h: "/admin/sanctions", alert: appeals > 0 },
    { l: "Anomalies ouvertes", v: anomalies, h: "/admin/anomalies", alert: anomalies > 0 }, { l: "Comptes restreints", v: suspended, h: "/admin/utilisateurs?status=restricted" },
  ];
  return (
    <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((x) => <Link key={x.l} href={x.h} className={`card p-5 transition hover:border-brand/60 ${x.alert ? "border-warn/60" : ""}`}><p className="text-3xl font-extrabold">{x.v}</p><p className="text-sm text-muted">{x.l}</p></Link>)}</div>
      <p className="text-sm text-muted">Les chiffres reflètent uniquement ce que votre rôle est autorisé à voir (RLS). Toutes les actions sensibles sont enregistrées dans le <Link href="/admin/journal" className="text-brand underline">journal d&apos;audit</Link>.</p></div>
  );
}
