// Supprime TOUS les comptes de démonstration (et, en cascade, leurs données).
import { serviceClient } from "./_env.ts";
const sb = serviceClient();
const { data } = await sb.from("profiles").select("id").eq("is_demo", true);
let n = 0; for (const p of data ?? []) { const { error } = await sb.auth.admin.deleteUser(p.id); if (!error) n++; else console.warn(p.id, error.message); }
console.log(`✔ ${n} compte(s) de démonstration supprimé(s).`);
