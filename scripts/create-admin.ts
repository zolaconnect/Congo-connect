// Usage : npm run create:admin -- email@exemple.com "Nom Complet" "MotDePasseFort12+"
// Crée (ou promeut) le PREMIER super administrateur. Le rôle staff ne peut pas être obtenu par l'inscription publique.
import { serviceClient } from "./_env.ts";
const [email, name, password] = process.argv.slice(2);
if (!email || !name) { console.error('Usage : npm run create:admin -- email "Nom" ["MotDePasse"]'); process.exit(1); }
const sb = serviceClient();
let id: string | undefined;
const { data: created, error } = await sb.auth.admin.createUser({ email, password: password || undefined, email_confirm: true, user_metadata: { full_name: name, role: "customer" } });
if (error) {
  if (!/already|exists|registered/i.test(error.message)) { console.error("✘", error.message); process.exit(1); }
  const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 }); id = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
  if (!id) { console.error("✘ Utilisateur introuvable"); process.exit(1); }
} else id = created.user.id;
// service_role : auth.uid() est NULL → les gardes l'autorisent. Opération tracée dans admin_logs.
const { error: e2 } = await sb.from("profiles").update({ role: "super_admin" }).eq("id", id);
if (e2) { console.error("✘", e2.message); process.exit(1); }
await sb.from("admin_logs").insert({ action: "bootstrap_super_admin", entity_type: "profile", entity_id: id, details: { email } });
console.log(`✔ ${email} est super administrateur.${password ? "" : " Utilisez « Mot de passe oublié » pour définir son mot de passe."}`);
