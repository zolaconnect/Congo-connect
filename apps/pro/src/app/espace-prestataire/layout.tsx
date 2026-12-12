import type { Metadata } from "next";
import { Bell, BadgeCheck, ClipboardList, Image as Img, LayoutDashboard, Send, User, Wrench, BadgeDollarSign } from "lucide-react";
import SpaceShell from "@/components/SpaceShell";
import { requireRole } from "@/lib/auth";
import { subscriptionsEnabled } from "@/lib/data";
export const metadata: Metadata = { title: { default: "Espace prestataire", template: "%s | Espace prestataire" }, robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(["provider"], "/espace-prestataire");
  const subs = await subscriptionsEnabled();
  const nav = [
    { href: "/espace-prestataire", label: "Tableau de bord", icon: LayoutDashboard }, { href: "/espace-prestataire/demandes", label: "Demandes reçues", icon: ClipboardList },
    { href: "/espace-prestataire/propositions", label: "Mes propositions", icon: Send }, { href: "/espace-prestataire/profil", label: "Mon profil", icon: User },
    { href: "/espace-prestataire/services", label: "Mes services", icon: Wrench }, { href: "/espace-prestataire/galerie", label: "Galerie", icon: Img },
    { href: "/espace-prestataire/verification", label: "Vérification", icon: BadgeCheck }, ...(subs ? [{ href: "/espace-prestataire/abonnement", label: "Abonnement", icon: BadgeDollarSign }] : []),
    { href: "/espace-prestataire/notifications", label: "Notifications", icon: Bell },
  ];
  return <SpaceShell title="Espace prestataire" subtitle={s.profile.full_name} nav={nav}>{children}</SpaceShell>;
}
