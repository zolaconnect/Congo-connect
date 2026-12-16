import Link from "next/link";
/** Message affiché à la place d'une page dont la fonctionnalité est coupée par l'administration. */
export default function FeatureOff({ title = "Cette fonction est momentanément indisponible", back = "/" }: { title?: string; back?: string }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-2 text-sm text-muted">Elle sera de nouveau accessible très bientôt.</p>
      <Link href={back} className="btn-primary mt-6">Retour</Link>
    </div>
  );
}
