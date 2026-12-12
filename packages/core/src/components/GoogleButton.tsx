"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Connexion / inscription avec Google (Supabase Auth, flux PKCE). Réservé à l'espace client :
 *  le personnel (admin) garde mot de passe + TOTP, les prestataires s'inscrivent par le formulaire pour que leur rôle soit correct. */
export default function GoogleButton({ next = "/", label = "Continuer avec Google" }: { next?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    setErr(null); setBusy(true);
    const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safe)}` } });
    if (error) { setBusy(false); setErr(/provider|enabled|unsupported/i.test(error.message) ? "La connexion Google n'est pas encore activée sur ce site." : "Connexion Google impossible. Réessayez."); }
  }
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="btn-outline w-full">{busy ? "Redirection…" : label}</button>
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
      <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-current opacity-20" />ou avec votre e-mail<span className="h-px flex-1 bg-current opacity-20" /></div>
    </div>
  );
}
