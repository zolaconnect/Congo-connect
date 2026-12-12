import { TriangleAlert } from "lucide-react";
import { isConfigured } from "@/lib/supabase/env";

/** Bandeau honnête : visible tant que Supabase n'est pas configuré (aucune donnée n'est simulée). */
export default function SetupNotice({ inline = false }: { inline?: boolean }) {
  if (isConfigured()) return null;
  return (
    <div role="status" className={`${inline ? "rounded-xl" : ""} flex items-start gap-3 border border-warn/40 bg-warn/10 px-4 py-3 text-sm`}>
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
      <p><strong>Base de données non connectée.</strong> Renseignez <code className="rounded bg-surface2 px-1">NEXT_PUBLIC_SUPABASE_URL</code> et <code className="rounded bg-surface2 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (voir <code className="rounded bg-surface2 px-1">README.md</code>). Tant que ce n&apos;est pas fait, les comptes, recherches et demandes sont désactivés — aucune donnée n&apos;est simulée.</p>
    </div>
  );
}
