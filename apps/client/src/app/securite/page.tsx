import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheck, ShieldCheck, ShieldQuestion } from "lucide-react";
import PageShell from "@/components/Prose";
import { REPORT_REASONS } from "@/lib/format";
export const metadata: Metadata = { title: "Centre de sécurité", description: "Niveaux de vérification, conseils anti-arnaque et signalement.", alternates: { canonical: "/securite" } };
export default function Page() {
  return (
    <PageShell narrow={false} title="Centre de sécurité" intro="La confiance se construit par des contrôles réels. Aucune plateforme ne peut promettre une garantie absolue contre les arnaques : voici ce que nous faisons, et ce que vous pouvez faire.">
      <div className="grid gap-5 md:grid-cols-4">
        {[{ i: ShieldQuestion, t: "Profil inscrit", d: "Compte créé. Aucun document n'a encore été contrôlé." }, { i: BadgeCheck, t: "Niveau 1 · Identité", d: "Carte d'identité, passeport, permis de conduire ou NUI examiné manuellement." }, { i: ShieldCheck, t: "Niveau 2 · Activité", d: "Registre de commerce ou autre document légal d'activité examiné manuellement." }, { i: ShieldCheck, t: "Niveau 3 · Selfie", d: "Selfie contrôlé par notre équipe. Tous les niveaux sont attribués après examen, jamais contre paiement." }].map((x) => <div key={x.t} className="card p-5"><x.i className="h-8 w-8 text-brand" /><h2 className="!mt-3 text-lg font-bold">{x.t}</h2><p className="mt-2 text-sm text-muted">{x.d}</p></div>)}
      </div>
      <h2>Nos engagements</h2>
      <ul><li>Aucun paiement ne donne <strong>jamais</strong> le badge vérifié.</li><li>Les pièces d&apos;identité sont stockées dans un espace privé, jamais affichées publiquement, et chaque consultation par un administrateur est journalisée.</li><li>Les avis exigent une prestation enregistrée ; l&apos;auto-évaluation est impossible.</li><li>Chaque signalement ouvre un dossier examiné par un humain ; une suspension est motivée par écrit et contestable.</li></ul>
      <h2>Vos réflexes anti-arnaque</h2>
      <ul><li>Ne payez jamais l&apos;intégralité à l&apos;avance à un inconnu ; préférez un acompte limité.</li><li>Gardez vos échanges et preuves. Méfiez-vous des prix anormalement bas et de l&apos;urgence artificielle.</li><li>Ne communiquez jamais vos codes (OTP, Mobile Money, mot de passe) : CONGO CONNECT ne les demande jamais.</li><li>Vérifiez le niveau de confiance du profil et lisez les avis.</li></ul>
      <h2>Que pouvez-vous signaler ?</h2>
      <ul>{["fake_profile", "impersonation", "scam_attempt", "fraudulent_payment", "harassment", "non_compliant_work", "dangerous_behavior"].map((k) => <li key={k}>{REPORT_REASONS[k]}</li>)}</ul>
      <p>Utilisez le bouton <strong>Signaler</strong> sur la fiche d&apos;un professionnel ou la page d&apos;une demande. Après examen, vous êtes notifié de la décision. Suivi : <Link href="/espace-client/signalements" className="text-brand underline">mes signalements</Link>.</p>
    </PageShell>
  );
}
