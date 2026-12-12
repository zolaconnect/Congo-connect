import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { deleteCategory, saveCategory } from "@/lib/actions/admin";
export const metadata = { title: "Catégories" };
export default async function Page() {
  await requireRole(["manager", "super_admin"], "/admin/categories"); const sb = await createClient();
  const { data } = await sb.from("categories").select("*").order("sort_order"); const roots = data?.filter((c) => !c.parent_id) ?? [];
  const opts: [string, string][] = [["", "— Catégorie principale —"], ...roots.map((r) => [r.id, r.name] as [string, string])];
  const fields = (c?: NonNullable<typeof data>[number]) => [
    { name: "name", label: "Nom", required: true, value: c?.name }, { name: "description", label: "Description", type: "textarea" as const, value: c?.description },
    { name: "parent_id", label: "Parent", type: "select" as const, options: opts, value: c?.parent_id ?? "" }, { name: "icon", label: "Icône (lucide)", value: c?.icon ?? "briefcase" },
    { name: "image", label: "Image (fichier local)", value: c?.image ?? "" }, { name: "sort_order", label: "Ordre", type: "number" as const, value: c?.sort_order ?? 0 },
    { name: "is_active", label: "Visible", type: "select" as const, options: [["1", "Oui"], ["0", "Non"]] as [string, string][], value: c?.is_active === false ? "0" : "1" }];
  return (
    <div className="space-y-4"><section className="card p-5"><h2 className="mb-3 font-bold">Nouvelle catégorie</h2><AdminForm action={saveCategory} fields={fields()} submit="Créer" variant="btn-primary" /></section>
      {data?.map((c) => <details key={c.id} className="card p-4"><summary className="cursor-pointer font-semibold">{c.parent_id ? "↳ " : ""}{c.name} <span className="text-xs font-normal text-muted">/{c.slug} {c.is_active ? "" : "· masquée"}</span></summary><div className="mt-3 grid gap-4 lg:grid-cols-[1fr_auto]"><AdminForm action={saveCategory} hidden={{ id: c.id }} fields={fields(c)} submit="Enregistrer" variant="btn-primary" /><AdminForm action={deleteCategory} hidden={{ id: c.id }} submit="Supprimer" variant="btn-danger" confirm="Supprimer cette catégorie ? Les sous-catégories seront supprimées ; impossible si des prestataires l'utilisent." /></div></details>)}</div>
  );
}
