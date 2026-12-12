import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import TrustBadge from "@/components/TrustBadge";
import { setRole, setTrustLevel, setUserStatus } from "@/lib/actions/admin";
import { dateFr, ROLE_LABEL } from "@/lib/format";
export const metadata = { title: "Comptes" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string }> }) {
  const sp = await searchParams; const me = await requireRole(["moderator", "super_admin"], "/admin/utilisateurs"); const sb = await createClient();
  let q = sb.from("profiles").select("id,full_name,role,status,phone,phone_verified_at,created_at,is_demo,providers(id,slug,business_name,trust_level,listing_status,documented_count,rating_count,rating_avg)").order("created_at", { ascending: false }).limit(60);
  if (sp.role) q = q.eq("role", sp.role); if (sp.status === "restricted") q = q.in("status", ["suspended", "banned"]);
  if (sp.q) q = q.ilike("full_name", `%${sp.q.replace(/[%_\\,()]/g, "")}%`);
  const { data } = await q;
  return (
    <div className="space-y-4"><form className="card flex flex-wrap items-end gap-3 p-4" role="search"><div><label className="label" htmlFor="q">Nom</label><input id="q" name="q" defaultValue={sp.q} className="input" /></div><div><label className="label" htmlFor="role">Rôle</label><select id="role" name="role" defaultValue={sp.role ?? ""} className="input"><option value="">Tous</option>{Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div><button className="btn-primary">Filtrer</button></form>
      <div className="space-y-3">{data?.map((u) => { const pr = (u.providers as unknown as { id: string; slug: string; business_name: string; trust_level: string; listing_status: string; documented_count: number; rating_count: number; rating_avg: number }[])?.[0]; return (
        <article key={u.id} className="card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{u.full_name} {u.is_demo && <span className="chip !border-warn text-warn">DÉMO</span>}</h3><p className="text-sm text-muted">{ROLE_LABEL[u.role]} · inscrit le {dateFr(u.created_at)} · tél. {u.phone ?? "—"} {u.phone_verified_at ? "✔ vérifié" : ""}</p></div>
          <div className="flex items-center gap-2">{pr && <TrustBadge level={pr.trust_level} compact />}<span className={`chip ${u.status !== "active" ? "!border-danger text-danger" : ""}`}>{u.status}</span></div></div>
          {pr && <p className="mt-2 text-sm text-muted">{pr.business_name} · {pr.listing_status} · {pr.documented_count} prestation(s) · {pr.rating_count} avis ({Number(pr.rating_avg).toFixed(1)})</p>}
          {u.id !== me.userId && (<details className="mt-3"><summary className="cursor-pointer text-sm text-brand">Actions</summary><div className="mt-3 grid gap-4 lg:grid-cols-2">
            {u.status === "active" ? <><AdminForm action={setUserStatus} hidden={{ user_id: u.id, action: "suspend" }} fields={[{ name: "reason", type: "textarea", label: "Justification écrite (obligatoire)", required: true }, { name: "days", type: "number", label: "Durée (jours, vide = indéfinie)", min: 1 }]} submit="Suspendre" variant="btn-outline" confirm={`Suspendre ${u.full_name} ?`} />
              <AdminForm action={setUserStatus} hidden={{ user_id: u.id, action: "ban" }} fields={[{ name: "reason", type: "textarea", label: "Justification du bannissement (obligatoire)", required: true }]} submit="Bannir définitivement" variant="btn-danger" confirm={`Bannir définitivement ${u.full_name} ? Le titulaire pourra contester.`} /></>
              : <AdminForm action={setUserStatus} hidden={{ user_id: u.id, action: "reactivate" }} fields={[{ name: "reason", type: "textarea", label: "Motif de réactivation" }]} submit="Réactiver" variant="btn-primary" confirm="Réactiver ce compte ?" />}
            {pr && <AdminForm action={setTrustLevel} hidden={{ provider_id: pr.id }} fields={[{ name: "level", type: "select", label: "Niveau de confiance", value: pr.trust_level, options: [["registered", "Inscrit (rétrograder)"], ["verified", "Identité vérifiée"], ["recommended", "Recommandé"]] }, { name: "note", type: "textarea", label: "Note" }]} submit="Modifier le niveau" confirm="Modifier le niveau de confiance ?" />}
            {me.profile.role === "super_admin" && u.role !== "provider" && <AdminForm action={setRole} hidden={{ user_id: u.id }} fields={[{ name: "role", type: "select", label: "Rôle", value: u.role, options: [["customer", "Client"], ["moderator", "Modérateur"], ["manager", "Gestionnaire"], ["super_admin", "Super administrateur"]] }]} submit="Changer le rôle" confirm="Changer le rôle de ce compte ?" />}
          </div></details>)}</article>); })}{!data?.length && <div className="card p-8 text-center text-muted">Aucun compte.</div>}</div></div>
  );
}
