/** Normalise un numéro congolais (+242) ou international. Retourne null si invalide. */
export function normalizePhone(raw: string): string | null {
  const s = raw.replace(/[\s.\-()]/g, "");
  if (/^\+[1-9][0-9]{7,14}$/.test(s)) return s;
  if (/^00[1-9][0-9]{7,14}$/.test(s)) return "+" + s.slice(2);
  if (/^242[0-9]{9}$/.test(s)) return "+" + s;
  if (/^0[0-9]{8}$/.test(s)) return "+242" + s;          // 06 123 4567 → +24206 1234567
  return null;
}
export const waLink = (num: string, text?: string) =>
  `https://wa.me/${num.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
