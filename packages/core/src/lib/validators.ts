import { z } from "zod";
import { normalizePhone } from "./phone";

const trimmed = (min: number, max: number, msg?: string) =>
  z.string().trim().min(min, msg ?? `Minimum ${min} caractères`).max(max, `Maximum ${max} caractères`);
const optNum = z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().min(0).max(1_000_000_000).optional());
const optStr = (max: number) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(max).optional());
const uuid = z.string().uuid("Identifiant invalide");
const phone = z.string().trim().transform((v, ctx) => { const n = normalizePhone(v); if (!n) { ctx.addIssue({ code: "custom", message: "Numéro invalide (ex. 06 123 4567 ou +242…)" }); return z.NEVER; } return n; });

export const password = z.string().min(8, "8 caractères minimum").max(72)
  .regex(/[a-zA-Z]/, "Ajoutez au moins une lettre").regex(/[0-9]/, "Ajoutez au moins un chiffre");

export const signupSchema = z.object({
  full_name: trimmed(2, 100, "Indiquez votre nom"), email: z.string().trim().toLowerCase().email("E-mail invalide").max(200),
  password, role: z.enum(["customer", "provider"]),
  phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
  terms: z.literal("on", { message: "Vous devez accepter les conditions d'utilisation" }),
});
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email("E-mail invalide"), password: z.string().min(1, "Mot de passe requis").max(72) });

export const profileSchema = z.object({ full_name: trimmed(2, 100), phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()), city: trimmed(2, 60), quartier: optStr(80) });

export const providerSchema = z.object({
  business_name: trimmed(2, 100), headline: optStr(140), bio: trimmed(30, 3000, "Présentez-vous en 30 caractères minimum"),
  category_id: uuid, zone_id: z.coerce.number().int().positive("Choisissez une zone"), quartier: optStr(80),
  skills: z.string().trim().max(600).default(""), price_from: optNum, price_to: optNum,
  price_unit: z.enum(["prestation", "heure", "jour", "m2", "course", "unité"]),
  whatsapp: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
  availability: z.enum(["available", "busy", "unavailable"]),
}).refine((d) => d.price_from == null || d.price_to == null || d.price_to >= d.price_from, { path: ["price_to"], message: "Le prix max doit être ≥ au prix min" });

export const serviceSchema = z.object({
  title: trimmed(3, 120), description: optStr(2000), category_id: z.preprocess((v) => (v === "" ? undefined : v), uuid.optional()),
  price_from: optNum, price_to: optNum, price_unit: z.enum(["prestation", "heure", "jour", "m2", "course", "unité"]),
});

export const requestSchema = z.object({
  title: trimmed(5, 120), description: trimmed(10, 3000), category_id: uuid, zone_id: z.coerce.number().int().positive("Choisissez une zone"),
  quartier: optStr(80), budget_min: optNum, budget_max: optNum,
  desired_date: z.preprocess((v) => (v === "" ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide").optional()),
  target_provider_id: z.preprocess((v) => (v === "" ? undefined : v), uuid.optional()),
  photos: z.string().default(""),
}).refine((d) => d.budget_min == null || d.budget_max == null || d.budget_max >= d.budget_min, { path: ["budget_max"], message: "Budget max < budget min" });

export const proposalSchema = z.object({ request_id: uuid, message: trimmed(10, 2000, "Détaillez votre proposition (10 caractères min.)"), price: z.coerce.number().int().min(0).max(1_000_000_000), estimated_days: optNum });
export const reviewSchema = z.object({ request_id: uuid, provider_id: uuid, rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(1500).default("") });
export const reportSchema = z.object({
  target_type: z.enum(["provider", "user", "review", "request", "service"]), target_id: uuid,
  reason: z.enum(["fake_profile", "impersonation", "scam_attempt", "fraudulent_payment", "harassment", "non_compliant_work", "dangerous_behavior", "abusive_review", "inappropriate_content", "other"]),
  details: trimmed(10, 3000, "Décrivez la situation (10 caractères min.)"), evidence: z.string().default(""),
});
export const contactSchema = z.object({ name: trimmed(2, 100), email: z.string().trim().email("E-mail invalide").max(200), subject: trimmed(3, 150), message: trimmed(10, 4000), website: z.string().max(0).optional() });
