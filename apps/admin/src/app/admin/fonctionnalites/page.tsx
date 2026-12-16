import { requireRole } from "@/lib/auth";
import { getSiteConfig } from "@/lib/data";
import { CONTENT, FEATURES, FEATURE_GROUPS, feature } from "@/lib/features";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import AdminForm from "@/components/AdminForm";
import { saveSetting } from "@/lib/actions/admin";

export const metadata = { title: "Fonctionnalités" };

/** Panneau de pilotage : chaque interrupteur agit immédiatement sur les sites client et professionnel, sans toucher au code. */
export default async function Page() {
  await requireRole(["super_admin"], "/admin/fonctionnalites");
  const cfg = await getSiteConfig();
  return (
    <div className="space-y-10">
      <header>
        <h2 className="text-2xl font-extrabold tracking-tight">Fonctionnalités</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">Activez ou coupez une fonction : le changement est appliqué aux sites en quelques secondes et journalisé. Une fonction coupée est aussi refusée côté base de données, pas seulement masquée.</p>
      </header>

      {FEATURE_GROUPS.map((g) => (
        <section key={g} aria-labelledby={g}>
          <h3 id={g} className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">{g}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {FEATURES.filter((f) => f.group === g).map((f) => {
              const on = feature(cfg, f.key);
              return (
                <li key={f.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><p className="font-semibold">{f.label} <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${on ? "bg-ok/15 text-ok" : "bg-surface2 text-muted"}`}>{on ? "Activé" : "Désactivé"}</span></p>
                    <p className="mt-0.5 text-sm text-muted">{f.desc}</p>{f.note && <p className="mt-1 text-xs text-warn">{f.note}</p>}</div>
                  <ActionForm action={saveSetting} className="shrink-0">
                    <input type="hidden" name="key" value={f.key} /><input type="hidden" name="type" value="boolean" /><input type="hidden" name="value" value={String(!on)} />
                    <SubmitButton className={on ? "btn-outline btn-sm" : "btn-primary btn-sm"} confirm={f.key === "maintenance_mode" && !on ? "Activer la maintenance rend les sites client et professionnel inaccessibles au public. Continuer ?" : undefined}>{on ? "Désactiver" : "Activer"}</SubmitButton>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section aria-labelledby="textes">
        <h3 id="textes" className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Textes et coordonnées</h3>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {CONTENT.map((c) => (
            <li key={c.key} className="p-4">
              <p className="font-semibold">{c.label}</p><p className="mb-2 text-sm text-muted">{c.desc}</p>
              <AdminForm action={saveSetting} hidden={{ key: c.key, type: "text" }} fields={[{ name: "value", type: c.long ? "textarea" : "text", value: cfg.content[c.key] ?? "", placeholder: c.def || undefined }]} submit="Enregistrer" inline variant="btn-primary" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
