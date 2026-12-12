export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
import { SELF_URL } from "../apps";
/** URL publique de l'application courante. */
export const SITE_URL = SELF_URL;
/** Vrai uniquement si les variables Supabase sont renseignées. */
export const isConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON);
export const hasServiceKey = () => Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && SUPABASE_URL);
const PLACEHOLDER_URL = "http://127.0.0.1:54321";
export const urlOrPlaceholder = () => SUPABASE_URL || PLACEHOLDER_URL;
export const anonOrPlaceholder = () => SUPABASE_ANON || "placeholder-anon-key";
/** URL publique d'un fichier du bucket public-images. */
export const publicImageUrl = (path?: string | null) =>
  path && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/public-images/${path}` : null;
