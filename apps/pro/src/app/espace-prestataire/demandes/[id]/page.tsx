import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { createClient } from "@/lib/supabase/server";
import ProposalForm from "@/components/ProposalForm";
import { dateFr, fcfa, PROPOSAL_STATUS } from "@/lib/format";
export const metadata = { title: "Détail de la demande" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); const sb = await createClient();
  const { data: r } = await sb.from("service_requests").select("*, categories(name), zones(name)").eq("id", id).maybeSingle();
  if (!r || !p) notFound();
  const { data: mine } = await sb.from("proposals").select("*").eq("request_id", id).eq("provider_id", p.id).maybeSingle();
  const signed = r.photos.length ? (await sb.storage.from("request-photos").createSignedUrls(r.photos, 3600)).data ?? [] : [];
  const cat = r.categories as unknown as { name: string }; const z = r.zones as unknown as { name: string } | null;
  const budget = r.budget_min || r.budget_max ? `${fcfa(r.budget_min)} – ${fcfa(r.budget_max)}` : undefined;
  return (
    <div className="space-y-6">
      <section className="card p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{r.title}</h2><p className="text-sm text-muted">{cat?.name} · {[r.quartier, z?.name].filter(Boolean).join(", ")} · par {r.customer_display_name}</p></div>{r.target_provider_id && <span className="chip !border-accent text-accent">Demande directe</span>}</div>
        <p className="mt-4 whitespace-pre-line">{r.description}</p><p className="mt-3 text-sm text-muted">Budget : <strong className="text-ink">{budget ?? "non précisé"}</strong> · Date souhaitée : <strong className="text-ink">{r.desired_date ? dateFr(r.desired_date) : "flexible"}</strong></p>
        {signed.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{signed.map((u, i) => u.signedUrl && <li key={i}><a href={u.signedUrl} target="_blank" rel="noopener noreferrer"><img src={u.signedUrl} alt={`Photo ${i + 1}`} loading="lazy" className="h-20 w-28 rounded-lg border border-line object-cover" /></a></li>)}</ul>}</section>
      <section className="card p-6"><h2 className="mb-3 text-lg font-bold">Ma réponse</h2>
        {mine ? <div className="space-y-2 text-sm"><p><span className="chip">{PROPOSAL_STATUS[mine.status]}</span> Prix proposé : <strong>{fcfa(mine.price)}</strong></p><p className="text-muted">{mine.message}</p></div>
          : r.status !== "open" ? <p className="text-muted">Cette demande n&apos;est plus ouverte.</p>
          : p.listing_status !== "published" ? <p className="text-warn">Publiez votre profil pour pouvoir répondre. <Link href="/espace-prestataire" className="underline">Tableau de bord</Link></p>
          : <ProposalForm requestId={r.id} budget={budget} />}</section>
      <p className="text-sm"><Link href={`/signaler?type=request&id=${r.id}&nom=${encodeURIComponent(r.title)}`} className="inline-flex items-center gap-1 text-muted hover:text-danger"><Flag className="h-4 w-4" />Signaler cette demande (suspecte, abusive…)</Link></p>
    </div>
  );
}
