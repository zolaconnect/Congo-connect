import Link from "next/link";
import { Bell } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { relativeFr } from "@/lib/format";
import { deleteNotification, markNotificationsRead } from "@/lib/actions/common";

export default async function NotificationsList({ userId }: { userId: string }) {
  const sb = await createClient();
  const { data } = await sb.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(60);
  const unread = (data ?? []).filter((n) => !n.read_at).length;
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Notifications {unread > 0 && <span className="chip ml-2 !bg-brand !text-brandink">{unread} non lue{unread > 1 ? "s" : ""}</span>}</h2>
        {unread > 0 && <form action={markNotificationsRead}><button className="btn-outline btn-sm">Tout marquer comme lu</button></form>}</div>
      {!data?.length ? <div className="card grid place-items-center gap-2 p-10 text-center text-muted"><Bell className="h-8 w-8" />Aucune notification pour le moment.</div> : (
        <ul className="space-y-2">{data.map((n) => (
          <li key={n.id} className={`card flex items-start justify-between gap-3 p-4 ${n.read_at ? "opacity-75" : "border-brand/40"}`}>
            <div className="min-w-0">{n.link ? <Link href={n.link} className="font-semibold hover:text-brand">{n.title}</Link> : <p className="font-semibold">{n.title}</p>}{n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}<p className="mt-1 text-xs text-muted">{relativeFr(n.created_at)}</p></div>
            <form action={deleteNotification}><input type="hidden" name="id" value={n.id} /><button className="btn-ghost btn-sm" aria-label="Supprimer la notification">✕</button></form>
          </li>))}</ul>)}
    </div>
  );
}
