"use client";
import { useActionState, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { SubmitButton } from "./ActionForm";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/actions/common";

/** Vérification du téléphone par OTP (SMS via Supabase Auth — nécessite un fournisseur SMS configuré). */
export default function PhoneOtp({ phone, verified }: { phone: string | null; verified: boolean }) {
  const [sent, sendAction] = useActionState(sendPhoneOtp, null);
  const [ver, verAction] = useActionState(verifyPhoneOtp, null);
  const [num, setNum] = useState(phone ?? "");
  if (verified || ver?.ok) return <p className="inline-flex items-center gap-2 rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok"><BadgeCheck className="h-4 w-4" />Téléphone vérifié {phone}</p>;
  return (
    <div className="space-y-4">
      <form action={sendAction} className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1"><label className="label" htmlFor="otp-phone">Numéro à vérifier</label><input id="otp-phone" name="phone" value={num} onChange={(e) => setNum(e.target.value)} inputMode="tel" placeholder="06 123 4567" className="input" required /></div>
        <SubmitButton className="btn-outline" pendingText="Envoi…">Recevoir le code SMS</SubmitButton>
      </form>
      {sent?.error && <p role="alert" className="text-sm text-danger">{sent.error}</p>}
      {sent?.ok && (
        <form action={verAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="phone" value={num} />
          <div><label className="label" htmlFor="otp-code">Code reçu</label><input id="otp-code" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="\d{4,8}" maxLength={8} className="input w-40" required /></div>
          <SubmitButton pendingText="Vérification…">Valider</SubmitButton>
        </form>
      )}
      {sent?.ok && <p className="text-sm text-ok">{sent.message}</p>}
      {ver?.error && <p role="alert" className="text-sm text-danger">{ver.error}</p>}
    </div>
  );
}
