const TZ = "Africa/Brazzaville";
export const fcfa = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ") + " FCFA";
export const priceRange = (from?: number | null, to?: number | null, unit?: string | null) => {
  const u = unit && unit !== "prestation" ? ` / ${unit}` : "";
  if (from == null && to == null) return "Sur devis";
  if (from != null && to != null && to !== from) return `${fcfa(from)} – ${fcfa(to)}${u}`;
  return `${from != null ? "dès " : ""}${fcfa(from ?? to)}${u}`;
};
export const dateFr = (d: string | Date | null | undefined, withTime = false) =>
  d ? new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(d)) : "—";
export const relativeFr = (d: string | Date) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return rtf.format(-Math.round(s / 86400), "day");
  return dateFr(d);
};
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

export const AVAILABILITY: Record<string, { label: string; tone: string }> = {
  available: { label: "Disponible", tone: "text-ok" },
  busy: { label: "Occupé", tone: "text-warn" },
  unavailable: { label: "Indisponible", tone: "text-danger" },
};
export const TRUST: Record<string, { label: string; short: string; desc: string }> = {
  registered: { label: "Profil inscrit", short: "Inscrit", desc: "Compte créé — identité non vérifiée." },
  verified: { label: "Identité vérifiée", short: "Vérifié", desc: "Téléphone contrôlé par code OTP et pièce d'identité examinée manuellement par un administrateur." },
  recommended: { label: "Professionnel recommandé", short: "Recommandé", desc: "Identité vérifiée, prestations documentées sur la plateforme et historique d'avis positif." },
};
export const REQUEST_STATUS: Record<string, string> = { open: "Ouverte", in_progress: "En cours", completed: "Terminée", cancelled: "Annulée" };
export const PROPOSAL_STATUS: Record<string, string> = { pending: "En attente", accepted: "Acceptée", rejected: "Non retenue", withdrawn: "Retirée" };
export const REPORT_REASONS: Record<string, string> = {
  fake_profile: "Faux profil", impersonation: "Usurpation d'identité", scam_attempt: "Tentative d'escroquerie",
  fraudulent_payment: "Paiement frauduleux", harassment: "Harcèlement", non_compliant_work: "Travail non conforme",
  dangerous_behavior: "Comportement dangereux", abusive_review: "Avis abusif", inappropriate_content: "Contenu inapproprié", other: "Autre",
};
export const REPORT_STATUS: Record<string, string> = { open: "Ouvert", in_review: "En cours d'examen", resolved: "Résolu", dismissed: "Classé sans suite" };
export const ROLE_LABEL: Record<string, string> = { customer: "Client", provider: "Prestataire", moderator: "Modérateur", manager: "Gestionnaire", super_admin: "Super administrateur" };
export const PRICE_UNITS = ["prestation", "heure", "jour", "m2", "course", "unité"] as const;
