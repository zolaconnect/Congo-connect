import Link from "next/link";
import { redirect } from "next/navigation";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import LoginForm from "@/components/LoginForm";
import GoogleButton from "@/components/GoogleButton";
import SetupNotice from "@/components/SetupNotice";
import { appUrl, CURRENT_APP } from "@/lib/apps";
import { forgotPassword, logout, resetPassword } from "@/lib/actions/auth";
import { appeal } from "@/lib/actions/common";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr } from "@/lib/format";
import { getSiteConfig } from "@/lib/data";
import { feature } from "@/lib/features";

const INFO: Record<string, string> = {
  admin: "Votre compte n'a pas accès à l'administration. Connectez-vous ici, à l'espace qui correspond à votre compte.",
  "autre-espace": "Votre compte correspond à un autre espace de CONGO CONNECT. Reconnectez-vous ici pour y accéder.",
};
const TITLES = { client: "Connexion", pro: "Connexion professionnel(le)", admin: "Administration" } as const;
const WELCOME = { client: "Heureux de vous revoir sur CONGO CONNECT.", pro: "Gérez votre profil, vos services et vos demandes.", admin: "Accès réservé à l'équipe CONGO CONNECT. Toute action est journalisée." } as const;

export async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string; error?: string; info?: string }> }) {
  const sp = await searchParams; const cfg = await getSiteConfig();
  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-md">
        <SetupNotice inline />
        <div className="card mt-4 p-7">
          <h1 className="text-2xl font-extrabold">{TITLES[CURRENT_APP]}</h1>
          <p className="mt-1 text-sm text-muted">{WELCOME[CURRENT_APP]}</p>
          {sp.info && INFO[sp.info] && <p className="mt-4 rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-sm">{INFO[sp.info]}</p>}
          {sp.reset && <p className="mt-4 rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">Mot de passe modifié. Connectez-vous.</p>}
          {sp.error && <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">Lien invalide ou expiré. Réessayez.</p>}
          {CURRENT_APP === "client" && feature(cfg, "feature_google_login") && <div className="mt-6"><GoogleButton next={sp.next ?? "/"} /></div>}
          <LoginForm next={sp.next} />
          {CURRENT_APP !== "admin" && <p className="mt-5 text-center text-sm text-muted">Pas encore de compte ? <Link href="/inscription" className="font-semibold text-brand">{CURRENT_APP === "pro" ? "Créer mon profil professionnel" : "Créer un compte"}</Link></p>}
        </div>
        {CURRENT_APP === "client" && <p className="mt-4 text-center text-sm text-muted">Vous êtes un(e) professionnel(le) ? <a href={appUrl("pro", "/connexion")} className="font-semibold text-brand">Accéder à l&apos;espace Pro</a></p>}
        {CURRENT_APP === "pro" && <p className="mt-4 text-center text-sm text-muted">Vous cherchez un professionnel ? <a href={appUrl("client", "/")} className="font-semibold text-brand">Aller sur CONGO CONNECT</a></p>}
      </div>
    </div>
  );
}

export function ForgotPage() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-12"><div className="card w-full max-w-md p-7">
      <h1 className="text-2xl font-extrabold">Mot de passe oublié</h1><p className="mt-1 text-sm text-muted">Nous vous enverrons un lien de réinitialisation.</p>
      <ActionForm action={forgotPassword} className="mt-6 space-y-4"><div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required className="input" /></div><SubmitButton className="btn-primary w-full">Envoyer le lien</SubmitButton></ActionForm>
    </div></div>
  );
}

export async function ResetPage() {
  const s = await getSession();
  if (!s) return <div className="container-x py-20 text-center"><p>Lien expiré ou invalide.</p><Link href="/mot-de-passe-oublie" className="btn-primary mt-4">Demander un nouveau lien</Link></div>;
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-12"><div className="card w-full max-w-md p-7">
      <h1 className="text-2xl font-extrabold">Nouveau mot de passe</h1>
      <ActionForm action={resetPassword} className="mt-6 space-y-4">
        <div><label className="label" htmlFor="password">Nouveau mot de passe</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></div>
        <div><label className="label" htmlFor="confirm">Confirmation</label><input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" /></div>
        <SubmitButton className="btn-primary w-full">Enregistrer</SubmitButton>
      </ActionForm>
    </div></div>
  );
}

export async function SuspendedPage() {
  const s = await getSession(); if (!s) redirect("/connexion");
  if (s.profile.status === "active") redirect("/");
  const sb = await createClient();
  const { data: sanctions } = await sb.from("sanctions").select("*").eq("user_id", s.userId).is("lifted_at", null).order("created_at", { ascending: false });
  return (
    <div className="container-x max-w-2xl py-12">
      <h1 className="text-3xl font-extrabold">{s.profile.status === "banned" ? "Compte banni" : "Compte suspendu"}</h1>
      <p className="mt-2 text-muted">Votre accès est restreint. Voici la décision motivée ; vous pouvez la contester, elle sera examinée par un autre membre de l&apos;équipe.</p>
      {(sanctions ?? []).map((x) => (
        <div key={x.id} className="card mt-6 p-6">
          <p className="text-sm text-muted">{x.kind === "ban" ? "Bannissement" : "Suspension"} · {dateFr(x.created_at)}{x.ends_at && ` · jusqu'au ${dateFr(x.ends_at)}`}</p>
          <p className="mt-2 font-semibold">Motif : {x.reason}</p>
          {x.appeal_status === "none" ? (
            <ActionForm action={appeal} className="mt-4 space-y-3"><input type="hidden" name="sanction_id" value={x.id} /><label className="label" htmlFor={`m${x.id}`}>Votre contestation</label><textarea id={`m${x.id}`} name="message" required minLength={20} maxLength={2000} rows={5} className="input" placeholder="Expliquez pourquoi cette décision est selon vous injustifiée, avec des éléments de preuve." /><SubmitButton confirm="Envoyer la contestation ?">Contester la décision</SubmitButton></ActionForm>
          ) : (
            <div className="mt-4 rounded-lg bg-surface2 p-3 text-sm"><p><strong>Contestation :</strong> {x.appeal_status === "pending" ? "en cours d'examen" : x.appeal_status === "accepted" ? "acceptée" : "rejetée"}</p>{x.appeal_decision_note && <p className="mt-1">{x.appeal_decision_note}</p>}</div>
          )}
        </div>
      ))}
      <form action={logout} className="mt-6"><button className="btn-outline">Se déconnecter</button></form>
    </div>
  );
}
