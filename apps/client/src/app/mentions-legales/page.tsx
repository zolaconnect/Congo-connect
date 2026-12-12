import type { Metadata } from "next";
import PageShell from "@/components/Prose";
export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };
export default function Page() {
  return (
    <PageShell title="Mentions légales">
      <p className="rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm"><strong>À compléter avant le lancement :</strong> raison sociale, forme juridique, numéro RCCM/NIU, adresse du siège, directeur de la publication et coordonnées de l&apos;hébergeur. Ce texte doit être validé par un juriste local.</p>
      <h2>Éditeur</h2><p>CONGO CONNECT — [raison sociale à renseigner], Congo-Brazzaville. Contact : voir la page <a href="/contact" className="text-brand underline">Contact</a>.</p>
      <h2>Hébergement</h2><p>Application hébergée sur Vercel Inc. ; base de données et fichiers hébergés par Supabase.</p>
      <h2>Rôle de la plateforme</h2><p>CONGO CONNECT est un service de mise en relation. Les prestations sont conclues directement entre clients et professionnels, qui en sont seuls responsables. La plateforme ne garantit pas la qualité des prestations et ne conserve aucun fonds.</p>
      <h2>Propriété intellectuelle</h2><p>Les marques, logos et contenus de CONGO CONNECT sont protégés. Les images de métiers sont illustratives et ne représentent pas les professionnels inscrits.</p>
    </PageShell>
  );
}
