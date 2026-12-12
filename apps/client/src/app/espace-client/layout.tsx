import type { Metadata } from "next";
import { Bell, ClipboardList, Contact, Flag, Heart, LayoutDashboard, Search, User } from "lucide-react";
import SpaceShell from "@/components/SpaceShell";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Espace client", template: "%s | Espace client" }, robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(["customer"], "/espace-client");
  const nav = [
    { href: "/espace-client", label: "Tableau de bord", icon: LayoutDashboard }, { href: "/espace-client/demandes", label: "Mes demandes", icon: ClipboardList },
    { href: "/recherche", label: "Rechercher", icon: Search }, { href: "/espace-client/favoris", label: "Favoris", icon: Heart },
    { href: "/espace-client/contacts", label: "Mes contacts", icon: Contact }, { href: "/espace-client/signalements", label: "Signalements", icon: Flag },
    { href: "/espace-client/notifications", label: "Notifications", icon: Bell }, { href: "/espace-client/profil", label: "Mon profil", icon: User },
  ];
  return <SpaceShell title="Espace client" subtitle={`Bonjour ${s.profile.full_name.split(" ")[0]}`} nav={nav}>{children}</SpaceShell>;
}
