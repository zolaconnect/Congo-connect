import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import ReportForm from "@/components/ReportForm";
import { REPORT_REASONS } from "@/lib/format";

export const metadata: Metadata = { title: "Signaler un problème", robots: { index: false } };
const TYPES = ["provider", "user", "review", "request", "service"];

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; id?: string; nom?: string }> }) {
  const sp = await searchParams;
  const s = await requireUser("/signaler");
  const valid = TYPES.includes(sp.type ?? "") && /^[0-9a-f-]{36}$/i.test(sp.id ?? "");
  return (
    <div className="container-x max-w-2xl py-12">
      <h1 className="text-3xl font-extrabold">Signaler un problème</h1>
      <p className="mt-2 text-muted">Chaque signalement ouvre un dossier examiné par un humain. Joignez des preuves (captures, photos) si possible. Les signalements abusifs peuvent être sanctionnés.</p>
      {valid ? <ReportForm userId={s.userId} type={sp.type!} id={sp.id!} name={sp.nom} reasons={REPORT_REASONS} /> : <p className="card mt-6 p-5">Pour signaler un profil, un avis ou une demande, utilisez le bouton « Signaler » présent sur la page concernée.</p>}
    </div>
  );
}
