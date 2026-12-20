/**
 * Registre unique des fonctionnalités et des textes pilotables depuis l'administration.
 * Une clé absente de la base prend la valeur par défaut ci-dessous.
 * Pour ajouter un interrupteur : l'ajouter ici (l'admin l'affiche tout seul) puis lire `feature(cfg, "clé")` où il s'applique.
 */
export type FeatureDef = { key: string; group: string; label: string; desc: string; def: boolean; note?: string };
export type ContentDef = { key: string; label: string; desc: string; def: string; long?: boolean };

export const FEATURE_GROUPS = ["Accès et inscriptions", "Parcours des utilisateurs", "Affichage", "Offres payantes", "Exploitation"] as const;

export const FEATURES: FeatureDef[] = [
  { key: "feature_client_signup", group: "Accès et inscriptions", label: "Inscription des clients", desc: "Permet à de nouveaux clients de créer un compte.", def: true },
  { key: "feature_provider_signup", group: "Accès et inscriptions", label: "Inscription des professionnels", desc: "Permet à de nouveaux professionnels de créer un compte.", def: true },
  { key: "feature_google_login", group: "Accès et inscriptions", label: "Connexion avec Google (clients)", desc: "Affiche le bouton Google. Il faut d'abord avoir configuré Google dans Supabase.", def: true },
  { key: "feature_requests", group: "Parcours des utilisateurs", label: "Demandes de service", desc: "Permet aux clients de publier des demandes et aux professionnels d'y répondre.", def: true },
  { key: "feature_reviews", group: "Parcours des utilisateurs", label: "Avis clients", desc: "Permet de laisser un avis après un service terminé. Les avis déjà publiés restent visibles.", def: true },
  { key: "feature_favorites", group: "Parcours des utilisateurs", label: "Favoris", desc: "Permet aux clients d'enregistrer des professionnels.", def: true },
  { key: "feature_portfolio", group: "Parcours des utilisateurs", label: "Galerie de réalisations", desc: "Permet aux professionnels d'ajouter des photos de leurs travaux.", def: true },
  { key: "feature_home_categories", group: "Affichage", label: "Métiers populaires sur l'accueil", desc: "Affiche la grille des métiers sous la barre de recherche.", def: true },
  { key: "feature_home_faq", group: "Affichage", label: "Questions fréquentes sur l'accueil", desc: "Affiche quelques questions de la FAQ en bas de la page d'accueil.", def: true },
  { key: "feature_theme_toggle", group: "Affichage", label: "Bouton mode sombre", desc: "Laisse chaque visiteur choisir entre mode clair et sombre.", def: false },
  { key: "subscriptions_enabled", group: "Offres payantes", label: "Abonnements et mises en avant", desc: "Affiche les tarifs et ouvre les paiements. Le badge « vérifié » ne s'achète jamais, quel que soit ce réglage.", def: false, note: "Les paiements automatiques ne sont pas branchés : les demandes sont confirmées à la main par l'administration." },
  { key: "maintenance_mode", group: "Exploitation", label: "Mode maintenance", desc: "Remplace les sites client et professionnel par une page d'attente. L'administration reste accessible.", def: false },
];

export const CONTENT: ContentDef[] = [
  { key: "hero_title", label: "Titre de la page d'accueil", desc: "Laissez vide pour le texte d'origine.", def: "Trouvez un pro près de chez vous" },
  { key: "hero_subtitle", label: "Sous-titre de la page d'accueil", desc: "Laissez vide pour le texte d'origine.", def: "Plombiers, électriciens, coiffeurs, informaticiens… contactez-les directement à Brazzaville.", long: true },
  { key: "announcement", label: "Bandeau d'annonce", desc: "Une phrase affichée en haut des sites client et professionnel. Vide = aucun bandeau.", def: "" },
  { key: "maintenance_message", label: "Message de maintenance", desc: "Affiché quand le mode maintenance est activé.", def: "Nous améliorons CONGO CONNECT. Revenez dans quelques instants.", long: true },
  { key: "support_whatsapp", label: "Numéro WhatsApp du support", desc: "Au format international, par exemple +242060000000.", def: "" },
  { key: "contact_email", label: "E-mail de contact", desc: "Affiché sur la page Contact.", def: "" },
  { key: "payment_link_premium", label: "Lien de paiement — Premium", desc: "Lien https créé chez votre prestataire de paiement. Tant qu'il est vide, le paiement Premium reste bloqué pour les professionnels.", def: "" },
  { key: "payment_link_promotion", label: "Lien de paiement — Promotion", desc: "Lien https pour les promotions. Tant qu'il est vide, les promotions restent bloquées.", def: "" },
  { key: "facebook_url", label: "Lien Facebook", desc: "Adresse complète commençant par https://", def: "" },
  { key: "instagram_url", label: "Lien Instagram", desc: "Adresse complète commençant par https://", def: "" },
  { key: "tiktok_url", label: "Lien TikTok", desc: "Adresse complète commençant par https://", def: "" },
];

export type SiteConfig = { features: Record<string, boolean>; content: Record<string, string> };
export const DEFAULT_CONFIG: SiteConfig = {
  features: Object.fromEntries(FEATURES.map((f) => [f.key, f.def])),
  content: Object.fromEntries(CONTENT.map((c) => [c.key, ""])),
};
export const feature = (cfg: SiteConfig, key: string) => cfg.features[key] ?? FEATURES.find((f) => f.key === key)?.def ?? true;
/** Texte éditable avec repli sur la valeur d'origine. */
export const text = (cfg: SiteConfig, key: string) => cfg.content[key]?.trim() || CONTENT.find((c) => c.key === key)?.def || "";
