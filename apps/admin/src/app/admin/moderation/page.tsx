import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { moderateContent } from "@/lib/actions/admin";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Modération des contenus" };
export default async function Page() {
  await requireRole(["moderator", "super_admin"], "/admin/moderation"); const sb = await createClient();
  const [{ data: reqs }, { data: svcs }, { data: provs }] = await Promise.all([
    sb.from("service_requests").select("id,title,description,moderation,created_at").order("created_at", { ascending: false }).limit(30),
    sb.from("services").select("id,title,moderation,created_at,providers(business_name)").order("created_at", { ascending: false }).limit(30),
    sb.from("providers").select("id,business_name,listing_status,created_at").in("listing_status", ["published", "hidden"]).order("created_at", { ascending: false }).limit(30)]);
  const row = (type: string, id: string, title: string, sub: string, hidden: boolean) => <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate font-semibold">{title}</p><p className="text-xs text-muted">{sub}</p></div><AdminForm action={moderateContent} hidden={{ type, id, hide: hidden ? "0" : "1" }} fields={hidden ? [] : [{ name: "note", placeholder: "Motif (obligatoire)", required: true }]} submit={hidden ? "Rétablir" : "Masquer"} inline variant={hidden ? "btn-outline" : "btn-danger"} confirm={hidden ? "Rétablir ?" : "Masquer ce contenu ?"} /></li>;
  return (
    <div className="space-y-6"><p className="text-sm text-muted">Masquer un contenu le retire du site et notifie son auteur avec le motif. Chaque action est journalisée.</p>
      <section className="card p-5"><h2 className="mb-2 font-bold">Profils prestataires</h2><ul className="divide-y divide-line">{provs?.map((p) => row("provider", p.id, p.business_name, `${p.listing_status} · ${dateFr(p.created_at)}`, p.listing_status === "hidden"))}</ul></section>
      <section className="card p-5"><h2 className="mb-2 font-bold">Services</h2><ul className="divide-y divide-line">{svcs?.map((s) => row("service", s.id, s.title, `${(s.providers as unknown as { business_name: string })?.business_name} · ${s.moderation}`, s.moderation === "hidden"))}</ul></section>
      <section className="card p-5"><h2 className="mb-2 font-bold">Demandes clients</h2><ul className="divide-y divide-line">{reqs?.map((r) => row("request", r.id, r.title, `${dateFr(r.created_at)} · ${r.moderation}`, r.moderation === "hidden"))}</ul></section></div>
  );
}
