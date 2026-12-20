import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { reviewPayment, updatePlan, saveSetting } from "@/lib/actions/admin";
import { dateFr, fcfa } from "@/lib/format";
export const metadata = { title: "Abonnements et publicités" };
export default async function Page() {
  const me = await requireRole(["manager", "super_admin"], "/admin/abonnements"); const sb = await createClient();
  const { data: flag } = await sb.from("site_settings").select("value").eq("key", "subscriptions_enabled").maybeSingle(); const enabled = flag?.value === true;
  const [{ data: plans }, { data: pays }, { data: subs }, { data: promos }] = await Promise.all([
    sb.from("plans").select("*").order("sort_order"),
    sb.from("payments").select("*, providers(business_name)").order("created_at", { ascending: false }).limit(60),
    sb.from("subscriptions").select("id,status,starts_at,expires_at,plan_code,providers(business_name)").order("created_at", { ascending: false }).limit(40),
    sb.from("promotions").select("id,status,weeks,price_fcfa,starts_at,ends_at,providers(business_name),categories(name)").order("created_at", { ascending: false }).limit(40)]);
  const proofPaths = (pays ?? []).filter((p) => p.proof_path && p.status === "pending").map((p) => p.proof_path as string);
  const signed = proofPaths.length ? (await sb.storage.from("private-documents").createSignedUrls(proofPaths, 600)).data ?? [] : [];
  const proofUrl = (path: string | null) => signed.find((x) => x.path === path)?.signedUrl ?? null;
  return (
    <div className="space-y-6">
      <section className={`card p-5 ${enabled ? "border-ok/50" : "border-warn/60"}`}>
        <h2 className="mb-1 font-bold">Offres et abonnements : {enabled ? "activés" : "désactivés"}</h2>
        <p className="mb-3 text-sm text-muted">{enabled ? "Les offres sont visibles sur le site et les professionnels peuvent souscrire." : "Rien n’est affiché aux visiteurs ni aux professionnels, et la base refuse toute création de paiement, d’abonnement ou de promotion. Préparez les tarifs ci-dessous, puis activez quand vous êtes prêt."}</p>
        {me.profile.role === "super_admin"
          ? <AdminForm action={saveSetting} hidden={{ key: "subscriptions_enabled", type: "boolean" }} fields={[{ name: "value", type: "select", options: [["true", "Activer les offres"], ["false", "Désactiver les offres"]], value: String(enabled) }]} submit="Enregistrer" inline variant="btn-primary" confirm="Changer l’état des offres pour tout le site ?" />
          : <p className="text-xs text-muted">Seul le super administrateur peut activer ou désactiver les offres.</p>}
      </section>
      <section className="card p-5"><h2 className="mb-1 font-bold">Tarifs (modifiables)</h2><p className="mb-3 text-xs text-muted">Aucune offre ne confère le badge « vérifié » : il dépend uniquement du contrôle d&apos;identité.</p><div className="grid gap-4 md:grid-cols-3">{plans?.map((p) => <AdminForm key={p.code} action={updatePlan} hidden={{ code: p.code }} fields={[{ name: "name", label: `Nom (${p.code}, par ${p.period === "month" ? "mois" : p.period === "week" ? "semaine" : "—"})`, value: p.name }, { name: "price", label: "Prix FCFA", type: "number", value: p.price_fcfa, min: 0 }, { name: "active", label: "Active", type: "select", options: [["1", "Oui"], ["0", "Non"]], value: p.is_active ? "1" : "0" }]} submit="Enregistrer" variant="btn-primary" />)}</div></section>
      <section className="card overflow-x-auto p-5"><h2 className="mb-3 font-bold">Paiements (payés via votre lien, avec capture d'écran à rapprocher de votre relevé)</h2><table className="table-x"><thead><tr><th>Prestataire</th><th>Objet</th><th>Montant</th><th>Référence</th><th>Capture</th><th>Statut</th><th>Facture</th><th></th></tr></thead><tbody>
        {pays?.map((p) => <tr key={p.id}><td>{(p.providers as unknown as { business_name: string })?.business_name}<div className="text-xs text-muted">{dateFr(p.created_at, true)}</div></td><td>{p.purpose} · {p.plan_code}</td><td>{fcfa(p.amount_fcfa)}</td><td className="font-mono text-xs">{p.provider_reference ?? "—"}</td><td className="text-xs">{proofUrl(p.proof_path) ? <a href={proofUrl(p.proof_path)!} target="_blank" rel="noopener noreferrer" className="underline">Voir la capture</a> : p.status === "pending" ? "—" : "Supprimée"}</td><td><span className="chip">{p.status}</span></td><td className="text-xs">{p.invoice_number ?? "—"}</td>
          <td>{p.status === "pending" && <div className="flex gap-2"><AdminForm action={reviewPayment} hidden={{ payment_id: p.id, confirm: "1" }} submit="Confirmer" variant="btn-primary" confirm={`Confirmer la réception de ${fcfa(p.amount_fcfa)} ?`} /><AdminForm action={reviewPayment} hidden={{ payment_id: p.id, confirm: "0" }} fields={[{ name: "note", placeholder: "Motif", required: true }]} submit="Rejeter" variant="btn-danger" /></div>}</td></tr>)}
        {!pays?.length && <tr><td colSpan={8} className="py-6 text-center text-muted">Aucun paiement.</td></tr>}</tbody></table></section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">Abonnements</h2><ul className="space-y-2 text-sm">{subs?.map((s) => <li key={s.id}><strong>{(s.providers as unknown as { business_name: string })?.business_name}</strong> — {s.plan_code} · {s.status}{s.expires_at ? ` · expire le ${dateFr(s.expires_at)}` : ""}</li>)}{!subs?.length && <li className="text-muted">Aucun.</li>}</ul></section>
        <section className="card p-5"><h2 className="mb-3 font-bold">Promotions</h2><ul className="space-y-2 text-sm">{promos?.map((s) => <li key={s.id}><strong>{(s.providers as unknown as { business_name: string })?.business_name}</strong> — {(s.categories as unknown as { name: string })?.name} · {s.weeks} sem. · {fcfa(s.price_fcfa)} · {s.status}{s.ends_at ? ` · jusqu'au ${dateFr(s.ends_at)}` : ""}</li>)}{!promos?.length && <li className="text-muted">Aucune.</li>}</ul></section></div></div>
  );
}
