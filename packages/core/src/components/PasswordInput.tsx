"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/** Champ mot de passe avec bouton afficher / masquer. */
export default function PasswordInput({ id = "password", name = "password", autoComplete = "current-password", minLength, required = true }: { id?: string; name?: string; autoComplete?: string; minLength?: number; required?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={shown ? "text" : "password"} autoComplete={autoComplete} required={required} minLength={minLength} className="input pr-12" autoCapitalize="none" spellCheck={false} />
      <button type="button" onClick={() => setShown((v) => !v)} aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={shown} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-ink">
        {shown ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
      </button>
    </div>
  );
}
