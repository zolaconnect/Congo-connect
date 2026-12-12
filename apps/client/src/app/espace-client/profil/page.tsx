import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import PhoneOtp from "@/components/PhoneOtp";
import { updateProfile } from "@/lib/actions/client";
export const metadata = { title: "Mon profil" };
export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  const { data: c } = await sb.from("customers").select("quartier").eq("id", s.userId).maybeSingle();
  return (
    <div className="max-w-2xl space-y-6">
      <ActionForm action={updateProfile} className="card space-y-4 p-6"><h2 className="text-lg font-bold">Informations personnelles</h2>
        <div><label className="label" htmlFor="full_name">Nom complet</label><input id="full_name" name="full_name" defaultValue={s.profile.full_name} required minLength={2} maxLength={100} className="input" /></div>
        <div><label className="label">E-mail</label><input value={s.email} disabled className="input opacity-70" /></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" defaultValue={s.profile.phone ?? ""} inputMode="tel" className="input" /></div><div><label className="label" htmlFor="city">Ville</label><input id="city" name="city" defaultValue={s.profile.city} required className="input" /></div></div>
        <div><label className="label" htmlFor="quartier">Quartier</label><input id="quartier" name="quartier" defaultValue={c?.quartier ?? ""} maxLength={80} className="input" /></div>
        <SubmitButton>Enregistrer</SubmitButton></ActionForm>
      <section className="card p-6"><h2 className="text-lg font-bold">Vérifier mon téléphone</h2><p className="mb-4 text-sm text-muted">Optionnel pour un client. Votre numéro n&apos;est jamais public.</p><PhoneOtp phone={s.profile.phone} verified={!!s.profile.phone_verified_at} /></section>
    </div>
  );
}
