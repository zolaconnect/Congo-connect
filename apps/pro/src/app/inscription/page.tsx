import Link from "next/link";
import type { Metadata } from "next";
import SignupForm from "@/components/SignupForm";
import SetupNotice from "@/components/SetupNotice";
import FeatureOff from "@/components/FeatureOff";
import { appUrl } from "@/lib/apps";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";

export const metadata: Metadata = { title: "Créer mon profil professionnel", description: "Inscrivez-vous gratuitement et présentez vos services aux clients de votre quartier." };

export default async function Page() {
  if (!feature(await getSiteConfig(), "feature_provider_signup")) return <div className="container-x py-16"><FeatureOff title="Les inscriptions sont momentanément fermées" /></div>;
  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-lg">
        <SetupNotice inline />
        <div className="card mt-4 p-7">
          <h1 className="text-3xl font-bold">Créer mon profil professionnel</h1>
          <p className="mt-1 text-sm text-muted">Gratuit. Ensuite : décrivez vos services, ajoutez vos photos et demandez la vérification de votre identité.</p>
          <SignupForm role="provider" />
          <p className="mt-5 text-center text-sm text-muted">Déjà inscrit(e) ? <Link href="/connexion" className="font-semibold text-brand">Se connecter</Link></p>
        </div>
        <p className="mt-4 text-center text-sm text-muted">Vous cherchez un professionnel ? <a href={appUrl("client", "/inscription")} className="font-semibold text-brand">Créez un compte client</a></p>
      </div>
    </div>
  );
}
