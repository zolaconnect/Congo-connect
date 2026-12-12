import { TRADE_IMAGES } from "./images";

export type Category = {
  id: string; slug: string; name: string; description: string; icon: string;
  image: string | null; parent_id: string | null; parent_slug: string | null; sort_order: number;
  provider_count?: number; children?: Category[];
};

type Seed = { slug: string; name: string; description: string; icon: string; image: string; parent?: string };

/** Contenu de repli STATIQUE (identique au seed SQL) : le site reste présentable avant que la base soit connectée. */
const ROOTS: Seed[] = [
  { slug: "batiment-depannage", name: "Bâtiment et dépannage", icon: "hammer", image: TRADE_IMAGES.maconnerie, description: "Plombiers, électriciens, maçons et artisans du bâtiment pour vos travaux et dépannages urgents." },
  { slug: "informatique-technologie", name: "Informatique et technologie", icon: "laptop", image: TRADE_IMAGES.informatique, description: "Dépannage d'ordinateurs, réseaux, installation, développement web et assistance numérique." },
  { slug: "beaute-esthetique", name: "Beauté et esthétique", icon: "scissors", image: TRADE_IMAGES.coiffure, description: "Coiffeurs, maquilleurs et spécialistes de la beauté, à domicile ou en salon." },
  { slug: "photographie-video", name: "Photographie et vidéo", icon: "camera", image: TRADE_IMAGES.photographie, description: "Photographes et vidéastes pour mariages, portraits, produits et événements." },
  { slug: "mode-couture", name: "Mode et couture", icon: "shirt", image: TRADE_IMAGES.couture, description: "Couturiers, stylistes et retoucheurs : sur-mesure, pagnes, retouches et créations." },
  { slug: "education-formation", name: "Éducation et formation", icon: "graduation-cap", image: TRADE_IMAGES["cours-particuliers"], description: "Cours particuliers, soutien scolaire et formations professionnelles." },
  { slug: "entretien-nettoyage", name: "Entretien et nettoyage", icon: "spray-can", image: TRADE_IMAGES.nettoyage, description: "Ménage, nettoyage de bureaux, de logements et entretien régulier." },
  { slug: "evenementiel", name: "Événementiel", icon: "party-popper", image: TRADE_IMAGES["decoration-evenementielle"], description: "Décoration, organisation et animation pour mariages, anniversaires et cérémonies." },
  { slug: "automobile", name: "Automobile", icon: "car", image: TRADE_IMAGES.mecanique, description: "Mécaniciens, électriciens auto et dépannage de véhicules." },
  { slug: "transport-livraison", name: "Transport et livraison", icon: "truck", image: TRADE_IMAGES.livraison, description: "Livreurs, coursiers et transporteurs pour vos colis et déménagements." },
];
const TRADES: Seed[] = [
  { slug: "plomberie", name: "Plomberie", icon: "droplets", image: TRADE_IMAGES.plomberie, parent: "batiment-depannage", description: "Fuites, installations sanitaires, chauffe-eau, canalisations." },
  { slug: "electricite", name: "Électricité", icon: "zap", image: TRADE_IMAGES.electricite, parent: "batiment-depannage", description: "Installations, dépannage, mise aux normes et câblage." },
  { slug: "maconnerie", name: "Maçonnerie", icon: "brick-wall", image: TRADE_IMAGES.maconnerie, parent: "batiment-depannage", description: "Construction, rénovation, carrelage, enduits et gros œuvre." },
  { slug: "informatique", name: "Informatique", icon: "laptop", image: TRADE_IMAGES.informatique, parent: "informatique-technologie", description: "Réparation, installation, réseaux et assistance informatique." },
  { slug: "coiffure", name: "Coiffure", icon: "scissors", image: TRADE_IMAGES.coiffure, parent: "beaute-esthetique", description: "Coupes, tresses, soins et coiffure à domicile ou en salon." },
  { slug: "photographie", name: "Photographie", icon: "camera", image: TRADE_IMAGES.photographie, parent: "photographie-video", description: "Portraits, événements, reportages et photos de produits." },
  { slug: "couture", name: "Couture", icon: "shirt", image: TRADE_IMAGES.couture, parent: "mode-couture", description: "Vêtements sur mesure, retouches et créations en tissus africains." },
  { slug: "cours-particuliers", name: "Cours particuliers", icon: "graduation-cap", image: TRADE_IMAGES["cours-particuliers"], parent: "education-formation", description: "Soutien scolaire, langues et préparation aux examens." },
  { slug: "nettoyage", name: "Nettoyage", icon: "spray-can", image: TRADE_IMAGES.nettoyage, parent: "entretien-nettoyage", description: "Ménage à domicile, bureaux et nettoyage après travaux." },
  { slug: "decoration-evenementielle", name: "Décoration événementielle", icon: "flower-2", image: TRADE_IMAGES["decoration-evenementielle"], parent: "evenementiel", description: "Décoration florale et scénographie pour vos réceptions." },
  { slug: "mecanique", name: "Mécanique", icon: "wrench", image: TRADE_IMAGES.mecanique, parent: "automobile", description: "Entretien, diagnostic et réparation automobile." },
  { slug: "livraison", name: "Livraison", icon: "bike", image: TRADE_IMAGES.livraison, parent: "transport-livraison", description: "Livraison de repas, colis et courses en moto ou véhicule." },
];

export function staticCategories(): Category[] {
  const mk = (s: Seed, i: number): Category => ({
    id: s.slug, slug: s.slug, name: s.name, description: s.description, icon: s.icon, image: s.image,
    parent_id: s.parent ?? null, parent_slug: s.parent ?? null, sort_order: i,
  });
  return [...ROOTS.map(mk), ...TRADES.map(mk)];
}

/** Assemble racines + enfants. */
export function nestCategories(flat: Category[]): Category[] {
  const byId = new Map(flat.map((c) => [c.id, { ...c, children: [] as Category[] }]));
  const roots: Category[] = [];
  for (const c of byId.values()) {
    const parent = c.parent_id ? byId.get(c.parent_id) : null;
    if (parent) { c.parent_slug = parent.slug; parent.children!.push(c); } else roots.push(c);
  }
  const sort = (a: Category, b: Category) => a.sort_order - b.sort_order;
  roots.sort(sort); roots.forEach((r) => r.children!.sort(sort));
  return roots;
}

/** Normalisation pour la recherche textuelle (sans accents, minuscules). */
export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
