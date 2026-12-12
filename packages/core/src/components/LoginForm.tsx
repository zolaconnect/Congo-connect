"use client";
import Link from "next/link";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { login } from "@/lib/actions/auth";

export default function LoginForm({ next }: { next?: string }) {
  return (
    <ActionForm action={login} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required className="input" /></div>
      <div><div className="flex justify-between"><label className="label" htmlFor="password">Mot de passe</label><Link href="/mot-de-passe-oublie" className="text-xs text-brand">Mot de passe oublié ?</Link></div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" /></div>
      <SubmitButton className="btn-primary w-full" pendingText="Connexion…">Se connecter</SubmitButton>
    </ActionForm>
  );
}
