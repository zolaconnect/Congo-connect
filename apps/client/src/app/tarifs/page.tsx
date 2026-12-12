import Link from "next/link";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import PageShell from "@/components/Prose";
import { notFound } from "next/navigation";
import { getPlans, subscriptionsEnabled } from "@/lib/data";
import { fcfa } from "@/lib/format";
import { appUrl } from "@/lib/apps";
export const revalidate = 60;
export const metadata: Metadata = { title: "Tarifs", description: "Gratuit, Premium à 2 000 FCFA par mois, Promotion dès 500 FCFA par semaine.", alternates: { canonical: "/tarifs" } };
export default async function Page() {
  if (!(await subscriptionsEnabled())) notFound();
  const plans = await getPlans();
  return (
    <PageShell narrow={false} title="Tarifs" intro="Gratuit pour les clients. Pour les prestataires : un profil gratuit, et des options de visibilité transparentes.">
      <div className="grid gap-5 md:grid-cols-3">
        {plans.map((p) => (
          <div key={p.code} className={`card flex flex-col p-6 ${p.code === "premium" ? "border-brand ring-2 ring-brand/30" : ""}`}>
            <h2 className="!mt-0 text-xl font-bold">{p.name}</h2>
            <p className="mt-3 text-3xl font-extrabold">{p.price_fcfa === 0 ? "0 FCFA" : <>{p.code === "promotion" ? "dès " : ""}{fcfa(p.price_fcfa)}<span className="text-base font-medium text-muted"> / {p.period === "month" ? "mois" : "semaine"}</span></>}</p>
            <ul className="mt-5 flex-1 !list-none !pl-0 space-y-2 text-sm">{(p.features as string[]).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" />{f}</li>)}</ul>
            <Link href={appUrl("pro", "/inscription")} className={`mt-6 ${p.code === "premium" ? "btn-primary" : "btn-outline"}`}>{p.price_fcfa === 0 ? "Commencer gratuitement" : "Créer mon compte puis souscrire"}</Link>
          </div>
        ))}
      </div>
      <div className="card p-5 text-sm"><strong>Important :</strong> aucun abonnement ni promotion ne donne le statut « vérifié ». Les profils mis en avant sont clairement étiquetés et le <Link href="/comment-ca-marche#classement" className="text-brand underline">classement est public</Link>. Au lancement, le règlement des offres est enregistré manuellement (référence Mobile Money) puis confirmé par l&apos;équipe, qui émet une facture numérotée. Les prix sont modifiables par l&apos;administration.</div>
    </PageShell>
  );
}
