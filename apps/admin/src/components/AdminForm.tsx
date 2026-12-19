"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import type { ActionState } from "@/lib/actions/helpers";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;
export type Field = { name: string; label?: string; type?: "text" | "email" | "textarea" | "number" | "select"; options?: [string, string][]; placeholder?: string; required?: boolean; value?: string | number; min?: number };

/** Mini-formulaire d'action d'administration : champs, bouton, confirmation, retour d'état. */
export default function AdminForm({ action, hidden = {}, fields = [], submit, confirm, variant = "btn-outline", inline = false }: { action: Action; hidden?: Record<string, string>; fields?: Field[]; submit: string; confirm?: string; variant?: string; inline?: boolean }) {
  return (
    <ActionForm action={action} className={inline ? "flex flex-wrap items-end gap-2" : "space-y-2"}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => (
        <div key={f.name} className={inline ? "min-w-32" : ""}>
          {f.label && <label className="label !mb-1 !text-xs" htmlFor={`${f.name}-${hidden.id ?? hidden.user_id ?? ""}`}>{f.label}</label>}
          {f.type === "textarea" ? <textarea id={`${f.name}-${hidden.id ?? hidden.user_id ?? ""}`} name={f.name} rows={2} required={f.required} placeholder={f.placeholder} defaultValue={f.value} className="input !py-1.5 text-xs" />
            : f.type === "select" ? <select id={`${f.name}-${hidden.id ?? hidden.user_id ?? ""}`} name={f.name} defaultValue={f.value} className="input !py-1.5 text-xs">{f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            : <input id={`${f.name}-${hidden.id ?? hidden.user_id ?? ""}`} name={f.name} type={f.type ?? "text"} required={f.required} placeholder={f.placeholder} defaultValue={f.value} min={f.min} className="input !py-1.5 text-xs" />}
        </div>
      ))}
      <SubmitButton className={`${variant} btn-sm`} confirm={confirm}>{submit}</SubmitButton>
    </ActionForm>
  );
}
