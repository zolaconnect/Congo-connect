// Données de DÉMONSTRATION pour tester l'interface. Jamais en production.
// Tous les comptes sont marqués is_demo = true, nommés « [DÉMO] … », sans avis ni note inventés,
// niveau de confiance « inscrit » (aucun faux badge). Suppression : npm run purge:demo
import { serviceClient } from "./_env.ts";
const sb = serviceClient();
const DEMO = [
  { name: "[DÉMO] Plomberie Test", cat: "plomberie", quartier: "Poto-Poto", skills: ["fuite", "installation sanitaire"], from: 5000, to: 25000 },
  { name: "[DÉMO] Électricité Test", cat: "electricite", quartier: "Bacongo", skills: ["installation", "dépannage"], from: 7000, to: 30000 },
  { name: "[DÉMO] Informatique Test", cat: "informatique", quartier: "Moungali", skills: ["réparation PC", "réseau"], from: 5000, to: 20000 },
  { name: "[DÉMO] Coiffure Test", cat: "coiffure", quartier: "Talangaï", skills: ["tresses", "coupe"], from: 3000, to: 15000 },
];
const { data: cats } = await sb.from("categories").select("id,slug"); const { data: zones } = await sb.from("zones").select("id").eq("city", "Brazzaville").limit(1);
let n = 0;
for (const [i, d] of DEMO.entries()) {
  const email = `demo.prestataire${i + 1}@cc-demo.invalid`;
  const { data, error } = await sb.auth.admin.createUser({ email, password: crypto.randomUUID() + "Aa1!", email_confirm: true, user_metadata: { full_name: d.name, role: "provider" } });
  if (error) { console.warn("• ignoré :", email, error.message); continue; }
  const uid = data.user.id;
  await sb.from("profiles").update({ is_demo: true }).eq("id", uid);
  const { error: e2 } = await sb.from("providers").update({ is_demo: true, headline: "Profil de démonstration — ne pas contacter", bio: "Compte fictif créé uniquement pour tester l'interface de CONGO CONNECT.", category_id: cats?.find((c) => c.slug === d.cat)?.id ?? null, zone_id: zones?.[0]?.id ?? null, quartier: d.quartier, skills: d.skills, price_from: d.from, price_to: d.to, listing_status: "published" }).eq("user_id", uid);
  if (e2) console.warn("• profil :", e2.message); else n++;
}
console.log(`✔ ${n} prestataire(s) de démonstration créé(s). Ils portent la mention DÉMO sur le site. Retrait : npm run purge:demo`);
