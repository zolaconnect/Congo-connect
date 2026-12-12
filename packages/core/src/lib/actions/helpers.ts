import "server-only";
import type { ZodType } from "zod";

export type ActionState = { ok: boolean; message?: string; error?: string; fieldErrors?: Record<string, string> } | null;
export const fail = (error: string, fieldErrors?: Record<string, string>): ActionState => ({ ok: false, error, fieldErrors });
export const success = (message?: string): ActionState => ({ ok: true, message });

/** Valide un FormData avec zod. Retourne { data } ou { state } (erreur prête à afficher). */
export function parseForm<T>(schema: ZodType<T>, fd: FormData): { ok: true; data: T } | { ok: false; state: ActionState } {
  const raw: Record<string, FormDataEntryValue> = {};
  for (const [k, v] of fd.entries()) if (!k.startsWith("$ACTION") && typeof v === "string") raw[k] = v;
  const r = schema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  const fieldErrors: Record<string, string> = {};
  for (const i of r.error.issues) fieldErrors[String(i.path[0] ?? "_")] ??= i.message;
  return { ok: false, state: fail(Object.values(fieldErrors)[0] ?? "Formulaire invalide", fieldErrors) };
}

/** Traduit les erreurs Postgres/RLS en messages compréhensibles. */
export function humanError(e: { message?: string; code?: string } | null | undefined): string {
  const m = e?.message ?? "";
  if (/row-level security|permission denied/i.test(m)) return "Action non autorisée.";
  if (e?.code === "23505" || /duplicate key/i.test(m)) return "Cette action a déjà été effectuée.";
  if (e?.code === "23514" || e?.code === "P0001" || e?.code === "42501" || e?.code === "23503") return m || "Données refusées.";
  if (/fetch failed|ECONNREFUSED|Failed to fetch/i.test(m)) return "Service indisponible : la base de données n'est pas joignable.";
  return m || "Une erreur est survenue. Réessayez.";
}
