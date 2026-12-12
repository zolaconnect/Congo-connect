"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Enroll = { id: string; qr: string; secret: string };

/** TOTP Supabase : enrôlement (première connexion) puis vérification du code à 6 chiffres. Aucun secret n'est stocké ici. */
export default function MfaForm({ next, factorId }: { next: string; factorId: string | null }) {
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [code, setCode] = useState(""); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const sb = createClient();

  async function start() {
    setErr(null); setBusy(true);
    // Un enrôlement abandonné (code jamais validé) laisse un facteur « non vérifié » : on le supprime avant de recommencer.
    const { data: list } = await sb.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `CONGO CONNECT ${Date.now().toString(36)}` });
    setBusy(false);
    if (error || !data) return setErr("Impossible de démarrer l'enrôlement. Réessayez dans un instant.");
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const id = factorId ?? enroll?.id; if (!id) return;
    if (!/^\d{6}$/.test(code)) return setErr("Le code comporte 6 chiffres.");
    setBusy(true);
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: id, code });
    setBusy(false);
    if (error) return setErr("Code incorrect ou expiré.");
    window.location.assign(next);
  }

  if (!factorId && !enroll) return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-muted">Les comptes d'administration exigent un code à usage unique. Installez une application d'authentification (Google Authenticator, Microsoft Authenticator, Aegis…) puis associez ce compte.</p>
      <button type="button" onClick={start} disabled={busy} className="btn-primary w-full">Associer mon application</button>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
    </div>
  );
  return (
    <form onSubmit={verify} className="mt-4 space-y-4">
      {enroll && <div className="space-y-2 text-sm">
        <p className="text-muted">1. Scannez ce QR code avec votre application, ou saisissez la clé manuellement :</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enroll.qr} alt="QR code d'enrôlement" className="mx-auto h-44 w-44 rounded-lg bg-white p-2" />
        <p className="break-all rounded-lg bg-surface2 p-2 text-center font-mono text-xs">{enroll.secret}</p>
        <p className="text-muted">2. Saisissez le code à 6 chiffres affiché :</p>
      </div>}
      <div><label className="label" htmlFor="code">Code à 6 chiffres</label>
        <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="input text-center text-xl tracking-[0.4em]" autoFocus /></div>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      <button disabled={busy} className="btn-primary w-full">Valider</button>
    </form>
  );
}
