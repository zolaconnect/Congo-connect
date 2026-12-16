import Link from "next/link";
import type { Metadata } from "next";
import SignupForm from "@/components/SignupForm";
import GoogleButton from "@/components/GoogleButton";
import SetupNotice from "@/components/SetupNotice";
import FeatureOff from "@/components/FeatureOff";
import { appUrl } from "@/lib/apps";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";

export const metadata: Metadata = { title: "Inscription", description: "Créez votre compte client sur CONGO CONNECT : trouvez et contactez des professionnels de confiance." };

export default async function Page() {
  const cfg = await getSiteConfig();
  if (!feature(cfg, "feature_client_signup")) return <div className="container-x py-16"><FeatureOff title="Les inscriptions sont momentanément fermées" /></div>;
  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-lg">
        <SetupNotice inline />
        <div className="card mt-4 p-7">
          <h1 className="text-3xl font-bold">Créer mon compte client</h1>
          <p className="mt-1 text-sm text-muted">Gratuit. Pour trouver un professionnel, publier une demande et laisser des avis.</p>
          {feature(cfg, "feature_google_login") && <div className="mt-6"><GoogleButton label="S'inscrire avec Google" /><p className="-mt-3 mb-4 text-xs text-muted">En continuant, vous acceptez les conditions d'utilisation.</p></div>}
          <SignupForm role="customer" />
          <p className="mt-5 text-center text-sm text-muted">Déjà inscrit ? <Link href="/connexion" className="font-semibold text-brand">Se connecter</Link></p>
        </div>
        <p className="mt-4 text-center text-sm text-muted">Vous êtes un(e) professionnel(le) ? <a href={appUrl("pro", "/inscription")} className="font-semibold text-brand">Créez votre profil sur l&apos;espace Pro</a></p>
      </div>
    </div>
  );
}
