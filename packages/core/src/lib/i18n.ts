import "server-only";
import { cookies } from "next/headers";

export type Locale = "fr" | "en";
const dict = {
  fr: {
    "nav.categories": "Catégories", "nav.search": "Rechercher", "nav.how": "Comment ça marche", "nav.pricing": "Tarifs", "nav.security": "Sécurité",
    "nav.login": "Connexion", "nav.signup": "Inscription", "nav.space": "Mon espace", "nav.logout": "Déconnexion",
    "hero.slogan": "Un souci à la maison\u00a0? Trouvez un pro de confiance près de chez vous.",
    "hero.sub": "Plombier, électricien, mécanicien, informaticien… Voyez qui est vérifié, qui est disponible dans votre quartier, et contactez-le directement par WhatsApp ou par téléphone.",
    "cta.find": "Trouver un professionnel", "cta.offer": "Proposer mes services", "search.placeholder": "Plombier, coiffeuse, cours de maths…",
  },
  en: {
    "nav.categories": "Categories", "nav.search": "Search", "nav.how": "How it works", "nav.pricing": "Pricing", "nav.security": "Safety",
    "nav.login": "Log in", "nav.signup": "Sign up", "nav.space": "My space", "nav.logout": "Log out",
    "hero.slogan": "Trouble at home? Find a trusted pro near you.",
    "hero.sub": "Plumber, electrician, mechanic, IT… See who is verified, who is available in your area, and contact them directly.",
    "cta.find": "Find a professional", "cta.offer": "Offer my services", "search.placeholder": "Plumber, hairdresser, maths lessons…",
  },
} as const;
export type Key = keyof (typeof dict)["fr"];

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get("cc_locale")?.value;
  return v === "en" ? "en" : "fr";
}
export async function getT() {
  const l = await getLocale();
  return (k: Key) => dict[l][k] ?? dict.fr[k];
}
