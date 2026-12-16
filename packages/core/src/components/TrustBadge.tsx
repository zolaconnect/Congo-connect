import { BadgeCheck, ShieldCheck, ShieldQuestion } from "lucide-react";
import { TRUST } from "@/lib/format";

/** Le badge reflète UNIQUEMENT les contrôles réellement effectués (jamais un paiement). */
export default function TrustBadge({ level, compact = false }: { level: string; compact?: boolean }) {
  const t = TRUST[level] ?? TRUST.registered;
  const style = level === "recommended" ? "bg-brand text-brandink" : level === "verified" ? "bg-surface2 text-ink" : "bg-surface2 text-muted";
  const Icon = level === "recommended" ? ShieldCheck : level === "verified" ? BadgeCheck : ShieldQuestion;
  return <span title={t.desc} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}><Icon className="h-3.5 w-3.5" />{compact ? t.short : t.label}</span>;
}
