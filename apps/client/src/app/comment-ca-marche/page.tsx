import type { Metadata } from "next";
import PageShell from "@/components/Prose";
export const metadata: Metadata = { title: "Comment ça marche", description: "Recherche, demandes, propositions, avis authentifiés et classement transparent.", alternates: { canonical: "/comment-ca-marche" } };
export default function Page() {
  return (
    <PageShell title="Comment ça marche" intro="CONGO CONNECT facilite la découverte, la vérification, la comparaison et la prise de contact. Vous gardez la liberté de choisir.">
      <h2>Pour les clients</h2>
      <ul><li><strong>Recherchez</strong> un professionnel par métier, quartier, budget, disponibilité, niveau de vérification et note.</li><li><strong>Publiez une demande</strong> (titre, description, quartier, budget indicatif, photos, date souhaitée) : les prestataires concernés peuvent y répondre.</li><li><strong>Comparez</strong> les propositions et choisissez librement.</li><li><strong>Terminez</strong> la demande, puis laissez un avis authentifié.</li></ul>
      <h2>Pour les prestataires</h2>
      <ul><li>Créez et publiez votre profil (métier, zone, tarifs indicatifs, galerie de réalisations, WhatsApp).</li><li>Recevez les demandes de votre domaine et proposez vos services.</li><li>Demandez la vérification d&apos;identité pour renforcer la confiance.</li></ul>
      <h2 id="classement">Classement transparent</h2>
      <p>L&apos;ordre « Recommandés » est calculé ainsi, sans aucune règle cachée :</p>
      <ul><li><strong>Note moyenne × 10</strong> + <strong>nombre d&apos;avis</strong> (plafonné à 20 points)</li><li><strong>Confiance :</strong> +15 professionnel recommandé, +8 identité vérifiée</li><li><strong>Premium :</strong> +5 · <strong>Promotion active :</strong> +10 (étiquetée « Sponsorisé »)</li><li><strong>Disponible :</strong> +2</li></ul>
      <p>Aucun paiement ne donne <strong>jamais</strong> le badge « vérifié » ni « recommandé ».</p>
      <h2>Paiements</h2>
      <p>Au lancement, client et prestataire conviennent directement du paiement. CONGO CONNECT ne détient aucun fonds. Des solutions comme le Mobile Money pourront être ajoutées après vérification des prestataires et conformité réglementaire.</p>
    </PageShell>
  );
}
