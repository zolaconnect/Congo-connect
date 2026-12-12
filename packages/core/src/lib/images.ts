import blur from "./image-blur.json";

export const IMG_BASE = "/images/congo-connect";
export const PLACEHOLDER = `${IMG_BASE}/placeholder.svg`;

/** Banque d'images fournie : un fichier individuel par métier (aucune planche composite). */
export const TRADE_IMAGES = {
  plomberie: "01-plomberie.jpg",
  electricite: "02-electricite.jpg",
  informatique: "03-informatique.jpg",
  coiffure: "04-coiffure.jpg",
  photographie: "05-photographie.jpg",
  couture: "06-couture.jpg",
  nettoyage: "07-nettoyage.jpg",
  "cours-particuliers": "08-cours-particuliers.jpg",
  mecanique: "09-mecanique.jpg",
  "decoration-evenementielle": "10-decoration-evenementielle.jpg",
  livraison: "11-livraison.jpg",
  maconnerie: "12-maconnerie.jpg",
} as const;

/** Point focal (object-position) pour ne jamais couper les visages dans les cadrages paysage. */
const FOCAL: Record<string, string> = {
  "01-plomberie.jpg": "60% 30%", "02-electricite.jpg": "65% 30%", "03-informatique.jpg": "55% 28%",
  "04-coiffure.jpg": "60% 30%", "05-photographie.jpg": "45% 30%", "06-couture.jpg": "55% 30%",
  "07-nettoyage.jpg": "55% 30%", "08-cours-particuliers.jpg": "55% 35%", "09-mecanique.jpg": "60% 30%",
  "10-decoration-evenementielle.jpg": "45% 30%", "11-livraison.jpg": "55% 30%", "12-maconnerie.jpg": "70% 25%",
};
export const focalOf = (file?: string | null) => (file && FOCAL[file]) || "50% 35%";
export const blurOf = (file?: string | null) => (file ? (blur as Record<string, string>)[file] : undefined);
export const imageSrc = (file?: string | null) => (file ? `${IMG_BASE}/${file}` : PLACEHOLDER);
