import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import AdminForm from "@/components/AdminForm";
import { setStaffByEmail } from "@/lib/actions/admin";
import { ROLE_LABEL, dateFr } from "@/lib/format";

export const metadata = { title: "Équipe" };
const ROLES: [string, string][] = [["moderator", "Modérateur"], ["manager", "Gestionnaire"], ["super_admin", "Super administrateur"]];

/** Gestion de l'équipe : réservée au super administrateur. */
export default async function Page() {
  const me = await requireRole(["super_admin"], "/admin/equipe");
  const sb = await createClient();
  const { data: staff, error } = await sb.rpc("admin_list_staff");
  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="text-lg font-bold">Ajouter un membre de l&apos;équipe</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted">La personne doit d&apos;abord créer un compte client avec son e-mail sur le site. Vous lui attribuez ensuite un rôle ici. Elle devra activer la double authentification (code à 6 chiffres) à sa première connexion à l&apos;administration.</p>
        <div className="mt-4"><AdminForm action={setStaffByEmail} inline fields={[{ name: "email", type: "email", label: "E-mail du compte", required: true, placeholder: "nom@exemple.com" }, { name: "role", type: "select", label: "Rôle", value: "moderator", options: ROLES }]} submit="Ajouter" variant="btn-primary" confirm="Donner cet accès à l'administration ?" /></div>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="font-semibold">Modérateur</dt><dd className="text-muted">Vérifications, signalements, avis, sanctions, comptes.</dd></div>
          <div><dt className="font-semibold">Gestionnaire</dt><dd className="text-muted">Catégories, abonnements, publicités, contenus.</dd></div>
          <div><dt className="font-semibold">Super administrateur</dt><dd className="text-muted">Tout, y compris fonctionnalités, paramètres et cette équipe.</dd></div>
        </dl>
      </section>

      <section className="card p-6">
        <h2 className="mb-3 text-lg font-bold">Équipe actuelle</h2>
        {error ? <p className="text-danger">Impossible de charger l&apos;équipe.</p> : (
          <ul className="divide-y divide-line">
            {(staff ?? []).map((m: { id: string; full_name: string; email: string; role: string; status: string; mfa_enabled: boolean; created_at: string }) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-semibold">{m.full_name} <span className="chip">{ROLE_LABEL[m.role]}</span> {m.id === me.userId && <span className="text-xs text-muted">(vous)</span>}</p>
                  <p className="text-sm text-muted">{m.email} · ajouté le {dateFr(m.created_at)} · double authentification {m.mfa_enabled ? "active" : "non activée"}{m.status !== "active" ? ` · compte ${m.status}` : ""}</p>
                </div>
                {m.id !== me.userId && (
                  <div className="flex flex-wrap gap-2">
                    <AdminForm action={setStaffByEmail} inline hidden={{ email: m.email }} fields={[{ name: "role", type: "select", value: m.role, options: ROLES }]} submit="Changer" confirm="Changer le rôle de ce membre ?" />
                    <AdminForm action={setStaffByEmail} hidden={{ email: m.email, role: "customer" }} submit="Retirer l'accès" variant="btn-danger" confirm="Retirer l'accès à l'administration ? Le compte redevient un compte client." />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
