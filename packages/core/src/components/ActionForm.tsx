"use client";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader } from "./Loader";
import type { ActionState } from "@/lib/actions/helpers";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

export function SubmitButton({ children, className = "btn-primary", pendingText = "Patientez…", confirm, disabled = false }: { children: React.ReactNode; className?: string; pendingText?: string; confirm?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled} aria-busy={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? (<><Loader />{pendingText}</>) : children}
    </button>
  );
}

/** Formulaire branché sur une Server Action : états de chargement, erreurs par champ, message de succès. */
export default function ActionForm({ action, children, className = "", resetOnSuccess = false, onSuccess }: { action: Action; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; onSuccess?: () => void }) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) { if (resetOnSuccess) ref.current?.reset(); onSuccess?.(); } }, [state, resetOnSuccess, onSuccess]);
  return (
    <form ref={ref} action={formAction} className={className} noValidate={false}>
      {children}
      <div aria-live="polite" className="mt-2 text-sm">
        {state?.error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-danger">{state.error}</p>}
        {state?.ok && state.message && <p className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-ok">{state.message}</p>}
      </div>
    </form>
  );
}

export function FieldError({ state, name }: { state?: ActionState; name: string }) {
  const e = state?.fieldErrors?.[name]; return e ? <p className="mt-1 text-xs text-danger">{e}</p> : null;
}
