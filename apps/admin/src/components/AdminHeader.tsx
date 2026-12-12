import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { getSession } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";

export default async function AdminHeader() {
  const s = await getSession();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night text-white">
      <div className="container-x flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-3"><Logo sub="ADMIN" className="[&_span]:!text-white [&_span.text-brand]:!text-[#f9c80e]" /><span className="hidden rounded-full border border-danger/60 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-red-300 sm:inline">Zone réservée</span></div>
        <div className="flex items-center gap-2">
          <span className="text-white [&_button]:!text-white"><ThemeToggle /></span>
          {s && <><span className="hidden text-sm text-white/70 sm:inline">{s.profile.full_name}</span><form action={logout}><button className="btn-ghost btn-sm !min-h-10 !w-10 !px-0 text-white" aria-label="Se déconnecter"><LogOut className="h-5 w-5" /></button></form></>}
        </div>
      </div>
    </header>
  );
}
