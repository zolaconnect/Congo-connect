import type { Metadata } from "next";
import PageShell from "@/components/Prose";
export const metadata: Metadata = { title: "Conditions d'utilisation", alternates: { canonical: "/conditions" } };
export default function Page() {
  return (
    <PageShell title="Conditions d'utilisation">
      <p className="rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm"><strong>Modèle à faire valider</strong> par un juriste avant publication.</p>
      <h2>1. Objet</h2><p>CONGO CONNECT met en relation des personnes recherchant un service et des professionnels. Elle n&apos;est pas partie aux contrats conclus entre eux.</p>
      <h2>2. Comptes</h2><p>Vous fournissez des informations exactes et protégez vos identifiants. Un compte peut être suspendu ou banni en cas de violation, par décision motivée et contestable depuis votre espace.</p>
      <h2>3. Contenus et avis</h2><p>Les avis exigent une prestation enregistrée ; les faux avis, l&apos;auto-évaluation et l&apos;usurpation d&apos;identité sont interdits et sanctionnés.</p>
      <h2>4. Vérification</h2><p>Le badge « vérifié » confirme uniquement les contrôles effectués et ne constitue pas une garantie absolue. Il ne peut jamais être obtenu par un paiement.</p>
      <h2>5. Offres payantes</h2><p>Aucune offre payante n’est proposée à ce jour. Si elles sont introduites, leurs conditions et leurs prix en FCFA seront publiés avant toute souscription.</p>
      <h2>6. Paiements entre utilisateurs</h2><p>Les paiements entre clients et prestataires se font en dehors de la plateforme, sous leur responsabilité. CONGO CONNECT ne détient aucun fonds.</p>
    </PageShell>
  );
}
