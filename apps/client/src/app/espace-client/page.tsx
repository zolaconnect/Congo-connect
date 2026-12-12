import Link from "next/link";
import { Bell, ClipboardList, Heart, Plus, Send } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { relativeFr, REQUEST_STATUS } from "@/lib/format";
import TestimonialBox from "./TestimonialBox";

export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  const [open, props, favs, notifs, recent, done] = await Promise.all([
    sb.from("service_requests").select("id", { count: "exact", head: true }).eq("customer_id", s.userId).in("status", ["open", "in_progress"]),
    sb.from("proposals").select("id, service_requests!inner(customer_id)", { count: "exact", head: true }).eq("status", "pending").eq("service_requests.customer_id", s.userId),
    sb.from("favorites").select("provider_id", { count: "exact", head: true }).eq("customer_id", s.userId),
    sb.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", s.userId).is("read_at", null),
    sb.from("service_requests").select("id,title,status,created_at").eq("customer_id", s.userId).order("created_at", { ascending: false }).limit(5),
    sb.from("service_requests").select("id", { count: "exact", head: true }).eq("customer_id", s.userId).eq("status", "completed"),
  ]);
  const stats = [{ l: "Demandes actives", v: open.count ?? 0, i: ClipboardList, h: "/espace-client/demandes" }, { l: "Propositions à examiner", v: props.count ?? 0, i: Send, h: "/espace-client/demandes" }, { l: "Favoris", v: favs.count ?? 0, i: Heart, h: "/espace-client/favoris" }, { l: "Notifications", v: notifs.count ?? 0, i: Bell, h: "/espace-client/notifications" }];
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((x) => <Link key={x.l} href={x.h} className="card p-5 transition hover:border-brand/60"><x.i className="h-5 w-5 text-brand" /><p className="mt-3 text-3xl font-extrabold">{x.v}</p><p className="text-sm text-muted">{x.l}</p></Link>)}</div>
      <section><div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-bold">Dernières demandes</h2><Link href="/espace-client/demandes/nouvelle" className="btn-primary btn-sm"><Plus className="h-4 w-4" />Nouvelle demande</Link></div>
        {recent.data?.length ? <ul className="space-y-2">{recent.data.map((r) => <li key={r.id}><Link href={`/espace-client/demandes/${r.id}`} className="card flex items-center justify-between gap-3 p-4 transition hover:border-brand/60"><span className="font-semibold">{r.title}</span><span className="text-sm text-muted">{REQUEST_STATUS[r.status]} · {relativeFr(r.created_at)}</span></Link></li>)}</ul>
          : <div className="card p-8 text-center text-muted">Vous n&apos;avez pas encore publié de demande.<div className="mt-4"><Link href="/espace-client/demandes/nouvelle" className="btn-primary">Publier ma première demande</Link></div></div>}</section>
      {(done.count ?? 0) > 0 && <TestimonialBox />}
    </div>
  );
}
