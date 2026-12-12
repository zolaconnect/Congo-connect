"use client";
import { useActionState } from "react";
import { appUrl } from "@/lib/apps";
import { SubmitButton } from "@/components/ActionForm";
import { signup } from "@/lib/actions/auth";

export default function SignupForm({ role }: { role: "customer" | "provider" }) {
  const [state, action] = useActionState(signup, null);
  const fe = (k: string) => state?.fieldErrors?.[k] ? <p className="mt-1 text-xs text-danger">{state.fieldErrors[k]}</p> : null;
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="role" value={role} />
      <div><label className="label" htmlFor="full_name">{role === "provider" ? "Nom ou nom commercial" : "Nom complet"}</label><input id="full_name" name="full_name" required minLength={2} maxLength={100} autoComplete="name" className="input" />{fe("full_name")}</div>
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="input" />{fe("email")}</div>
      <div><label className="label" htmlFor="phone">Téléphone <span className="font-normal text-muted">(facultatif)</span></label><input id="phone" name="phone" type="tel" placeholder="06 123 4567" autoComplete="tel" className="input" />{fe("phone")}<p className="hint">Il ne sera jamais affiché publiquement. Vous pourrez le vérifier par code SMS (OTP).</p></div>
      <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />{fe("password")}<p className="hint">8 caractères minimum, avec lettres et chiffres.</p></div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="terms" required className="mt-1 h-4 w-4 accent-[var(--brand)]" /><span>J&apos;accepte les <a href={appUrl("client", "/conditions")} className="text-brand underline" target="_blank">conditions d&apos;utilisation</a> et la <a href={appUrl("client", "/confidentialite")} className="text-brand underline" target="_blank">politique de confidentialité</a>.</span></label>
      {fe("terms")}
      <div aria-live="polite">
        {state?.error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
        {state?.ok && <p className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{state.message}</p>}
      </div>
      <SubmitButton className="btn-primary w-full" pendingText="Création du compte…">Créer mon compte</SubmitButton>
    </form>
  );
}
