import { BadgeCheck, ShieldCheck, ShieldQuestion } from "lucide-react";
import { TRUST } from "@/lib/format";

/** Le badge reflète UNIQUEMENT les contrôles réellement effectués (jamais un paiement). */
export default function TrustBadge({ level, compact = false }: { level: string; compact?: boolean }) {
  const t = TRUST[level] ?? TRUST.registered;
  const style = level === "recommended" ? "border-accent/50 bg-accent/10 text-accent" : level === "verified" ? "border-brand/40 bg-brand/10 text-brand" : "border-line bg-surface2 text-muted";
  const Icon = level === "recommended" ? ShieldCheck : level === "verified" ? BadgeCheck : ShieldQuestion;
  return <span title={t.desc} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${style}`}><Icon className="h-3.5 w-3.5" />{compact ? t.short : t.label}</span>;
}
