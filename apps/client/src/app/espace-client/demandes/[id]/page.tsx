import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr, fcfa, PROPOSAL_STATUS, REQUEST_STATUS, priceRange } from "@/lib/format";
import TrustBadge from "@/components/TrustBadge";
import { Stars } from "@/components/Stars";
import { AcceptButton, CancelButton, CompleteButton, ReviewForm } from "@/components/MiniActions";
export const metadata = { title: "Détail de la demande" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params; const sp = await searchParams;
  const s = await requireRole(["customer"]); const sb = await createClient();
  const { data: r } = await sb.from("service_requests").select("*, categories(name), zones(name)").eq("id", id).eq("customer_id", s.userId).maybeSingle();
  if (!r) notFound();
  const { data: props } = await sb.from("proposals").select("*").eq("request_id", id).order("price");
  const ids = (props ?? []).map((p) => p.provider_id);
  const { data: pros } = ids.length ? await sb.from("provider_public").select("id,slug,business_name,trust_level,rating_avg,rating_count,price_from,price_to,price_unit").in("id", ids) : { data: [] };
  const byId = new Map((pros ?? []).map((p) => [p.id, p]));
  const { data: review } = await sb.from("reviews").select("rating,comment").eq("request_id", id).maybeSingle();
  const accepted = (props ?? []).find((p) => p.id === r.accepted_proposal_id);
  const signed = r.photos.length ? (await sb.storage.from("request-photos").createSignedUrls(r.photos, 3600)).data ?? [] : [];
  const cat = r.categories as unknown as { name: string }; const zone = r.zones as unknown as { name: string } | null;

  return (
    <div className="space-y-6">
      {sp.cree && <p className="rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-ok">Demande publiée ! Les professionnels concernés ont été notifiés.</p>}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{r.title}</h2><p className="text-sm text-muted">{cat?.name} · {[r.quartier, zone?.name].filter(Boolean).join(", ")} · publiée le {dateFr(r.created_at)}</p></div><span className="chip">{REQUEST_STATUS[r.status]}</span></div>
        <p className="mt-4 whitespace-pre-line">{r.description}</p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3"><div><dt className="text-muted">Budget</dt><dd className="font-semibold">{r.budget_min || r.budget_max ? `${fcfa(r.budget_min)} – ${fcfa(r.budget_max)}` : "Non précisé"}</dd></div><div><dt className="text-muted">Date souhaitée</dt><dd className="font-semibold">{r.desired_date ? dateFr(r.desired_date) : "Flexible"}</dd></div><div><dt className="text-muted">Mode</dt><dd className="font-semibold">{r.target_provider_id ? "Demande directe" : "Ouverte aux pros concernés"}</dd></div></dl>
        {signed.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{signed.map((u, i) => u.signedUrl && <li key={i}><a href={u.signedUrl} target="_blank" rel="noopener noreferrer"><img src={u.signedUrl} alt={`Photo ${i + 1} de la demande`} loading="lazy" className="h-20 w-28 rounded-lg border border-line object-cover" /></a></li>)}</ul>}
        <div className="mt-5 flex flex-wrap gap-3">{r.status === "in_progress" && <CompleteButton id={r.id} />}{(r.status === "open" || r.status === "in_progress") && <CancelButton id={r.id} />}</div>
      </section>

      <section><h2 className="mb-3 text-xl font-bold">Propositions ({props?.length ?? 0})</h2>
        {!props?.length ? <div className="card p-8 text-center text-muted">Aucune proposition pour l&apos;instant. Les professionnels concernés ont été notifiés.</div> : (
          <div className="card overflow-x-auto"><table className="table-x"><caption className="sr-only">Comparaison des propositions</caption><thead><tr><th>Prestataire</th><th>Confiance</th><th>Note</th><th>Prix proposé</th><th>Délai</th><th>Message</th><th></th></tr></thead><tbody>
            {props.map((p) => { const pr = byId.get(p.provider_id); return (
              <tr key={p.id} className={p.id === r.accepted_proposal_id ? "bg-ok/5" : ""}>
                <td>{pr ? <Link href={`/professionnels/${pr.slug}`} className="font-semibold hover:text-brand">{pr.business_name}</Link> : "—"}</td>
                <td>{pr && <TrustBadge level={pr.trust_level} compact />}</td>
                <td>{pr && pr.rating_count > 0 ? <span className="inline-flex items-center gap-1"><Stars value={Number(pr.rating_avg)} size="h-3 w-3" />{Number(pr.rating_avg).toFixed(1)}</span> : <span className="text-muted">—</span>}</td>
                <td className="font-bold text-brand">{fcfa(p.price)}</td><td>{p.estimated_days != null ? `${p.estimated_days} j` : "—"}</td>
                <td className="max-w-xs text-muted">{p.message}</td>
                <td>{p.status === "pending" && r.status === "open" ? <AcceptButton proposalId={p.id} requestId={r.id} /> : <span className="chip">{PROPOSAL_STATUS[p.status]}</span>}</td></tr>); })}</tbody></table></div>)}
      </section>

      {r.status === "completed" && accepted && (
        <section className="card p-6"><h2 className="text-lg font-bold">Votre avis</h2>
          {review ? <div className="mt-3"><Stars value={review.rating} /><p className="mt-2 text-sm text-muted">{review.comment || "Aucun commentaire."}</p></div>
            : <div className="mt-3"><p className="mb-3 text-sm text-muted">Cet avis sera lié à votre demande (preuve de prestation) et ne pourra plus être modifié.</p><ReviewForm requestId={r.id} providerId={accepted.provider_id} /></div>}</section>)}
      <p className="text-sm"><Link href={`/signaler?type=request&id=${r.id}&nom=${encodeURIComponent(r.title)}`} className="inline-flex items-center gap-1 text-muted hover:text-danger"><Flag className="h-4 w-4" />Un problème avec cette demande ?</Link></p>
    </div>
  );
}
