import type { Metadata } from "next";
import PageShell from "@/components/Prose";
export const metadata: Metadata = { title: "Confidentialité", alternates: { canonical: "/confidentialite" } };
export default function Page() {
  return (
    <PageShell title="Politique de confidentialité">
      <p className="rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm"><strong>Modèle à faire valider</strong> par un juriste (loi congolaise n° 29-2019 sur la protection des données à caractère personnel).</p>
      <h2>Données collectées</h2><p>Identité (nom, e-mail, téléphone), contenu des profils et demandes, journaux de contact et statistiques de consultation anonymisées (empreinte salée, sans stockage d&apos;adresse IP).</p>
      <h2>Pièces d&apos;identité</h2><ul><li>Stockées dans un espace privé et chiffré, accessibles uniquement aux modérateurs habilités.</li><li>Jamais affichées publiquement. Chaque consultation est journalisée.</li><li>Utilisées uniquement pour la vérification d&apos;identité.</li></ul>
      <h2>Position géographique</h2><p>Seuls l&apos;arrondissement et le quartier sont affichés. Aucune position exacte n&apos;est publiée sans votre autorisation.</p>
      <h2>Vos droits</h2><p>Accès, rectification, suppression : via votre espace ou la page Contact.</p>
    </PageShell>
  );
}
