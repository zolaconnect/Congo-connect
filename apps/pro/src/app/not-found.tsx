import Link from "next/link";
import { appUrl } from "@/lib/apps";
export default function NotFound() {
  return <div className="container-x grid min-h-[60vh] place-items-center py-20 text-center"><div><p className="text-6xl font-extrabold text-brand">404</p><h1 className="mt-3 text-2xl font-bold">Page introuvable</h1><p className="mt-2 text-muted">Cette page n&apos;existe pas ou a été déplacée.</p><div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn-primary">Accueil</Link><a href={appUrl("client", "/")} className="btn-outline">Site clients</a></div></div></div>;
}
