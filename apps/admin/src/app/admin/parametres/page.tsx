import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { saveSetting } from "@/lib/actions/admin";
export const metadata = { title: "Paramètres" };
export default async function Page() {
  await requireRole(["super_admin"], "/admin/parametres"); const sb = await createClient();
  const { data } = await sb.from("site_settings").select("*").order("key");
  return (
    <div className="space-y-3"><h2 className="text-xl font-bold">Paramètres du site</h2><p className="text-sm text-muted">Réservé au super administrateur. Chaque modification est journalisée. Ne jamais y stocker de secret : ces valeurs sont lisibles publiquement.</p>
      {data?.map((x) => { const t = typeof x.value === "number" ? "number" : typeof x.value === "boolean" ? "boolean" : "text"; const v = typeof x.value === "string" ? x.value : JSON.stringify(x.value);
        return <div key={x.key} className="card p-4"><p className="mb-2 font-mono text-sm font-semibold">{x.key}</p>
          {t === "boolean" ? <AdminForm action={saveSetting} hidden={{ key: x.key, type: "boolean" }} fields={[{ name: "value", type: "select", options: [["true", "Activé"], ["false", "Désactivé"]], value: String(x.value) }]} submit="Enregistrer" inline variant="btn-primary" />
            : t === "number" ? <AdminForm action={saveSetting} hidden={{ key: x.key, type: "number" }} fields={[{ name: "value", type: "number", value: v }]} submit="Enregistrer" inline variant="btn-primary" />
            : typeof x.value === "string" ? <AdminForm action={saveSetting} hidden={{ key: x.key, type: "text" }} fields={[{ name: "value", value: v }]} submit="Enregistrer" inline variant="btn-primary" />
            : <pre className="overflow-x-auto rounded-lg bg-surface2 p-2 text-xs">{v}</pre>}</div>; })}</div>
  );
}
