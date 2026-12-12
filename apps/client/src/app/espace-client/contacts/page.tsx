import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dateFr } from "@/lib/format";
export const metadata = { title: "Mes contacts" };
export default async function Page() {
  const s = await requireRole(["customer"]); const sb = await createClient();
  const { data } = await sb.from("contact_events").select("provider_id,channel,created_at").eq("customer_id", s.userId).order("created_at", { ascending: false }).limit(200);
  const ids = [...new Set((data ?? []).map((x) => x.provider_id))];
  const { data: pros } = ids.length ? await sb.from("provider_public").select("id,slug,business_name,category_name").in("id", ids) : { data: [] };
  const map = new Map((pros ?? []).map((p) => [p.id, p]));
  const last = new Map<string, { channel: string; created_at: string; n: number }>();
  for (const e of data ?? []) { const c = last.get(e.provider_id); if (c) c.n++; else last.set(e.provider_id, { channel: e.channel, created_at: e.created_at, n: 1 }); }
  return (
    <div><h2 className="mb-1 text-xl font-bold">Mes contacts</h2><p className="mb-4 text-sm text-muted">Professionnels que vous avez contactés via WhatsApp ou une demande directe — utile pour retrouver un échange.</p>
      {!last.size ? <div className="card p-10 text-center text-muted">Aucun contact pour le moment.</div> : <div className="card overflow-x-auto"><table className="table-x"><thead><tr><th>Professionnel</th><th>Dernier canal</th><th>Contacts</th><th>Dernier contact</th></tr></thead><tbody>
        {[...last.entries()].map(([id, v]) => { const p = map.get(id); return <tr key={id}><td>{p ? <Link className="font-semibold hover:text-brand" href={`/professionnels/${p.slug}`}>{p.business_name}</Link> : <span className="text-muted">Profil non disponible</span>}<div className="text-xs text-muted">{p?.category_name}</div></td><td>{v.channel === "whatsapp" ? "WhatsApp" : "Demande directe"}</td><td>{v.n}</td><td>{dateFr(v.created_at, true)}</td></tr>; })}</tbody></table></div>}</div>
  );
}
