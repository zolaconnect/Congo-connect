import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { Stars } from "@/components/Stars";
import { moderateContent } from "@/lib/actions/admin";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Avis" };
export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const sp = await searchParams; await requireRole(["moderator", "super_admin"], "/admin/avis"); const sb = await createClient();
  let q = sb.from("reviews").select("id,rating,comment,status,report_count,created_at,providers(business_name),profiles!reviews_reviewer_id_fkey(full_name)").order("created_at", { ascending: false }).limit(80);
  if (sp.f === "reported") q = q.gt("report_count", 0); if (sp.f === "hidden") q = q.eq("status", "hidden");
  const { data } = await q;
  return (
    <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-3 text-xl font-bold">Modération des avis</h2>{[["", "Tous"], ["reported", "Signalés"], ["hidden", "Masqués"]].map(([k, l]) => <Link key={k} href={k ? `?f=${k}` : "?"} className={`chip ${(sp.f ?? "") === k ? "!bg-brand !text-brandink" : ""}`}>{l}</Link>)}</div>
      {data?.map((r) => { const pv = r.providers as unknown as { business_name: string }; const rv = r.profiles as unknown as { full_name: string }; const hidden = r.status === "hidden";
        return <article key={r.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-3"><Stars value={r.rating} /><span className="text-sm text-muted">{rv?.full_name} → {pv?.business_name} · {dateFr(r.created_at)}</span></div><div className="flex gap-2">{r.report_count > 0 && <span className="chip !border-warn text-warn">{r.report_count} signalement(s)</span>}<span className="chip">{r.status}</span></div></div>
          {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}<div className="mt-3"><AdminForm action={moderateContent} hidden={{ type: "review", id: r.id, hide: hidden ? "0" : "1" }} fields={hidden ? [] : [{ name: "note", label: "Motif de masquage", required: true }]} submit={hidden ? "Republier" : "Masquer"} inline variant={hidden ? "btn-outline" : "btn-danger"} confirm={hidden ? "Republier cet avis ?" : "Masquer cet avis ?"} /></div></article>; })}
      {!data?.length && <div className="card p-8 text-center text-muted">Aucun avis.</div>}</div>
  );
}
