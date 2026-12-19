import type { Metadata } from "next";
import { Activity, BadgeCheck, Bell, Flag, Gavel, LayoutDashboard, ListChecks, MessageSquareWarning, ScrollText, Settings, ShieldCheck, ToggleRight, ShieldAlert, Star, Tags, Users, Wallet } from "lucide-react";
import SpaceShell from "@/components/SpaceShell";
import { requireRole, STAFF } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/format";
export const metadata: Metadata = { title: { default: "Administration", template: "%s | Administration" }, robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requireRole(STAFF, "/admin"); const r = s.profile.role; const mod = r === "moderator" || r === "super_admin"; const mgr = r === "manager" || r === "super_admin";
  const nav = [
    { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, ok: true }, { href: "/admin/fonctionnalites", label: "Fonctionnalités", icon: ToggleRight, ok: r === "super_admin" },
    { href: "/admin/equipe", label: "Équipe", icon: ShieldCheck, ok: r === "super_admin" },
    { href: "/admin/utilisateurs", label: "Comptes", icon: Users, ok: mod }, { href: "/admin/verifications", label: "Vérifications", icon: BadgeCheck, ok: mod },
    { href: "/admin/signalements", label: "Signalements", icon: Flag, ok: mod }, { href: "/admin/sanctions", label: "Sanctions & recours", icon: Gavel, ok: mod },
    { href: "/admin/avis", label: "Avis", icon: Star, ok: mod }, { href: "/admin/moderation", label: "Modération", icon: ShieldAlert, ok: mod },
    { href: "/admin/anomalies", label: "Anomalies", icon: Activity, ok: mod }, { href: "/admin/categories", label: "Catégories", icon: Tags, ok: mgr },
    { href: "/admin/abonnements", label: "Abonnements & pubs", icon: Wallet, ok: mgr }, { href: "/admin/contenus", label: "Contenus", icon: MessageSquareWarning, ok: true },
    { href: "/admin/journal", label: "Journal d'audit", icon: ScrollText, ok: true }, { href: "/admin/parametres", label: "Paramètres", icon: Settings, ok: r === "super_admin" },
    { href: "/admin/notifications", label: "Notifications", icon: Bell, ok: true },
  ].filter((n) => n.ok);
  return <SpaceShell title="Administration" subtitle={`${s.profile.full_name} · ${ROLE_LABEL[r]}`} nav={nav}>{children}</SpaceShell>;
}
