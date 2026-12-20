// Valide les migrations SQL + RLS + règles de sécurité sur un vrai Postgres (PGlite, en mémoire).
// Le schéma `auth` / `storage` de Supabase est émulé par un petit « stub ». Usage : npm run db:test
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const db = new PGlite({ extensions: { pg_trgm, unaccent, pgcrypto } });

const STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema extensions;
create table auth.mfa_factors (user_id uuid, status text);
create table auth.users (id uuid primary key default gen_random_uuid(), email text, phone text, phone_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;
await db.exec(STUB);

// ── Migrations ──
const dir = join(root, "supabase/migrations");
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  try { await db.exec(readFileSync(join(dir, f), "utf8")); console.log("✔ migration", f); }
  catch (e) { console.error("✘ migration", f, "\n  ", e.message); process.exit(1); }
}

// ── Mini framework ──
let pass = 0, fail = 0;
const results = [];
const ok = (name, cond) => { (cond ? pass++ : fail++); results.push(`${cond ? "  ✔" : "  ✘"} ${name}`); };
const as = async (uid, sql, params, aal = 'aal2') => {
  await db.exec("reset role");
  if (uid === "anon") { await db.exec("set role anon; select set_config('request.jwt.claim.sub','',false)"); }
  else if (uid === "service") { await db.exec("set role service_role; select set_config('request.jwt.claim.sub','',false)"); }
  else { await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false); select set_config('request.jwt.claims','{"sub":"${uid}","aal":"${aal}"}',false)`); }
  try { return await db.query(sql, params); } finally { await db.exec("reset role; select set_config('request.jwt.claim.sub','',false); select set_config('request.jwt.claims','',false)"); }
};
const fails = async (name, uid, sql, re, aal) => {
  try { await as(uid, sql, undefined, aal); ok(name + " (aurait dû échouer)", false); }
  catch (e) { ok(name, re ? re.test(e.message) : true); if (re && !re.test(e.message)) results.push("      ↳ message: " + e.message); }
};
const su = (sql, params) => db.query(sql, params);

const mkUser = async (email, meta = {}) => (await su(`insert into auth.users(email, raw_user_meta_data) values ($1,$2) returning id`, [email, JSON.stringify(meta)])).rows[0].id;

// ── Données ──
const C1 = await mkUser("c1@t.test", { full_name: "Marie Kimbembé", role: "customer" });
const C2 = await mkUser("c2@t.test", { full_name: "Jean Mavoungou" });
const P1 = await mkUser("p1@t.test", { full_name: "Atelier Plomberie Test", role: "provider" });
const P2 = await mkUser("p2@t.test", { full_name: "Coiffure Test", role: "provider" });
const HACK = await mkUser("hack@t.test", { full_name: "Hacker", role: "super_admin" });
const MOD = await mkUser("m@t.test", { full_name: "Modo" });
const MGR = await mkUser("g@t.test", { full_name: "Gest" });
const SUP = await mkUser("s@t.test", { full_name: "Super" });
await su(`update profiles set role='moderator' where id=$1`, [MOD]);
await su(`update profiles set role='manager' where id=$1`, [MGR]);
await su(`update profiles set role='super_admin' where id=$1`, [SUP]);
const cat = async (slug) => (await su(`select id from categories where slug=$1`, [slug])).rows[0]?.id;
const PLOMB = await cat("plomberie"), COIFF = await cat("coiffure"), BAT = await cat("batiment-depannage");
const zone = (await su(`select id from zones where slug='brazzaville-poto-poto'`)).rows[0].id;
const prov = async (uid) => (await su(`select id from providers where user_id=$1`, [uid])).rows[0].id;
const PR1 = await prov(P1), PR2 = await prov(P2);

console.log("\n── Référentiels ──");
ok("15 zones", (await su(`select count(*)::int c from zones`)).rows[0].c === 15);
ok("22 catégories (10 racines + 12 métiers)", (await su(`select count(*)::int c from categories`)).rows[0].c === 22);
ok("10 racines", (await su(`select count(*)::int c from categories where parent_id is null`)).rows[0].c === 10);
ok("12 métiers avec image", (await su(`select count(*)::int c from categories where parent_id is not null and image like '%.jpg'`)).rows[0].c === 12);
ok("3 offres (0 / 2000 / 500)", JSON.stringify((await su(`select price_fcfa from plans order by sort_order`)).rows.map(r=>r.price_fcfa)) === "[0,2000,500]");

console.log("\n── Création de comptes & élévation de privilèges ──");
ok("profil créé automatiquement", (await su(`select count(*)::int c from profiles`)).rows[0].c === 8);
ok("inscription avec role=super_admin → customer", (await su(`select role from profiles where id=$1`, [HACK])).rows[0].role === "customer");
ok("compte prestataire → ligne providers", PR1 && PR2);
await fails("client ne peut pas se promouvoir", C1, `update profiles set role='super_admin' where id='${C1}'`, /protégé/);
await fails("client ne peut pas se réactiver / changer statut", C1, `update profiles set status='banned' where id='${C1}'`, /protégé/);
await fails("client ne peut pas se déclarer vérifié (téléphone)", C1, `update profiles set phone_verified_at=now() where id='${C1}'`, /protégé/);
ok("client modifie son propre nom", (await as(C1, `update profiles set full_name='Marie K.' where id='${C1}' returning id`)).rows.length === 1);
ok("client ne voit pas les autres profils", (await as(C1, `select id from profiles`)).rows.length === 1);
ok("staff voit tous les profils", (await as(MOD, `select id from profiles`)).rows.length === 8);
await fails("anonyme ne lit pas profiles", "anon", `select * from profiles`, /permission denied/);
await fails("anonyme ne lit pas providers (WhatsApp privé)", "anon", `select whatsapp from providers`, /permission denied/);

console.log("\n── Prestataire : champs protégés & publication ──");
await fails("prestataire ne peut pas s'attribuer le badge vérifié", P1, `update providers set trust_level='verified' where id='${PR1}'`, /protégé/);
await fails("prestataire ne peut pas gonfler sa note", P1, `update providers set rating_avg=5, rating_count=99 where id='${PR1}'`, /protégé/);
await fails("publication refusée si profil incomplet", P1, `update providers set listing_status='published' where id='${PR1}'`, /incomplet/);
ok("complétion du profil + publication", (await as(P1, `update providers set category_id='${PLOMB}', zone_id=${zone}, bio='Plombier professionnel, installations et dépannages à Brazzaville.', headline='Plombier', price_from=5000, whatsapp='242060000001', skills='{fuite,chauffe-eau}', listing_status='published' where id='${PR1}' returning id`)).rows.length === 1);
await su(`update providers set category_id='${COIFF}', zone_id=${zone}, bio='Coiffeuse à domicile, tresses et coupes modernes sur Brazzaville.', listing_status='published' where id='${PR2}'`);
ok("anonyme lit provider_public (2 profils)", (await as("anon", `select id from provider_public`)).rows.length === 2);
const pub = (await as("anon", `select * from provider_public limit 1`)).rows[0];
ok("provider_public n'expose ni téléphone, ni WhatsApp, ni user_id", !("whatsapp" in pub) && !("phone" in pub) && !("user_id" in pub) && !("full_name" in pub));
ok("un autre prestataire ne peut pas modifier mon profil", (await as(P2, `update providers set headline='piraté' where id='${PR1}' returning id`)).rows.length === 0);

console.log("\n── Demandes, propositions, avis ──");
const req = (await as(C1, `insert into service_requests(customer_id,title,description,category_id,zone_id) values ('${C1}','Fuite sous évier','Fuite importante sous l''évier de la cuisine','${PLOMB}',${zone}) returning id, customer_display_name, status`)).rows[0];
ok("demande créée, nom abrégé « Marie K. »", req.customer_display_name === "Marie K." && req.status === "open");
ok("notification envoyée au prestataire concerné (plomberie)", (await su(`select count(*)::int c from notifications where user_id=$1 and type='new_request'`, [P1])).rows[0].c === 1);
ok("pas de notification au coiffeur", (await su(`select count(*)::int c from notifications where user_id=$1 and type='new_request'`, [P2])).rows[0].c === 0);
ok("statut forcé à open à l'insertion", (await as(C1, `insert into service_requests(customer_id,title,description,category_id,status) values ('${C1}','Titre ok','Description assez longue ok','${PLOMB}','completed') returning status`)).rows[0].status === "open");
ok("le prestataire concerné voit la demande", (await as(P1, `select id from service_requests where id='${req.id}'`)).rows.length === 1);
ok("le coiffeur (autre métier) ne voit pas la demande", (await as(P2, `select id from service_requests where id='${req.id}'`)).rows.length === 0);
ok("C2 ne voit pas la demande de C1", (await as(C2, `select id from service_requests where id='${req.id}'`)).rows.length === 0);
await fails("un prestataire hors catégorie ne peut pas proposer", P2, `insert into proposals(request_id,provider_id,message,price) values ('${req.id}','${PR2}','Je peux le faire demain matin','10000')`, /row-level security/);
const prop = (await as(P1, `insert into proposals(request_id,provider_id,message,price) values ('${req.id}','${PR1}','Je peux passer demain matin.',15000) returning id`)).rows[0].id;
ok("le client est notifié de la proposition", (await su(`select count(*)::int c from notifications where user_id=$1 and type='new_proposal'`, [C1])).rows[0].c === 1);
await fails("proposition en double refusée", P1, `insert into proposals(request_id,provider_id,message,price) values ('${req.id}','${PR1}','Deuxième proposition...',1)`, /duplicate|unique/);
await fails("avis impossible avant prestation terminée", C1, `insert into reviews(provider_id,reviewer_id,request_id,rating) values ('${PR1}','${C1}','${req.id}',5)`, /row-level security/);
await fails("C2 ne peut pas accepter la proposition de C1", C2, `select accept_proposal('${prop}')`, /Non autorisé/);
await as(C1, `select accept_proposal('${prop}')`);
ok("proposition acceptée → demande « in_progress »", (await su(`select status from service_requests where id='${req.id}'`)).rows[0].status === "in_progress");
await fails("le prestataire ne peut pas terminer la demande", P1, `select complete_request('${req.id}')`, /Non autorisé/);
await fails("demande en cours non modifiable par le client", C1, `update service_requests set title='Autre titre' where id='${req.id}'`, /ne peut plus être modifiée/);
await as(C1, `select complete_request('${req.id}')`);
ok("prestations documentées = 1", (await su(`select documented_count from providers where id='${PR1}'`)).rows[0].documented_count === 1);
await fails("C2 ne peut pas laisser d'avis (pas son client)", C2, `insert into reviews(provider_id,reviewer_id,request_id,rating) values ('${PR1}','${C2}','${req.id}',5)`, /row-level security/);
await fails("C1 ne peut pas se faire passer pour C2", C1, `insert into reviews(provider_id,reviewer_id,request_id,rating) values ('${PR1}','${C2}','${req.id}',5)`, /row-level security/);
ok("C1 publie un avis authentique", (await as(C1, `insert into reviews(provider_id,reviewer_id,request_id,rating,comment) values ('${PR1}','${C1}','${req.id}',5,'Très pro, rapide.') returning id`)).rows.length === 1);
await fails("un seul avis par prestation", C1, `insert into reviews(provider_id,reviewer_id,request_id,rating) values ('${PR1}','${C1}','${req.id}',4)`, /duplicate|unique/);
ok("note agrégée mise à jour (5.00 / 1 avis)", JSON.stringify((await su(`select rating_avg::float a, rating_count c from providers where id='${PR1}'`)).rows[0]) === '{"a":5,"c":1}');
ok("avis public sans nom complet (« Marie K. »)", (await as("anon", `select reviewer_display from reviews_public`)).rows[0].reviewer_display === "Marie K.");
ok("UPDATE avis par le client = 0 ligne", (await as(C1, `update reviews set rating=1 where request_id='${req.id}' returning id`)).rows.length === 0);

console.log("\n── Vérification d'identité & niveaux de confiance ──");
const vr = (await as(P1, `insert into verification_requests(user_id,provider_id,user_note) values ('${P1}','${PR1}','Voici mes pièces') returning id`)).rows[0].id;
await as(P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr}','${P1}','id_card','${P1}/${vr}/cni.jpg','image/jpeg',120000)`);
await fails("chemin de document hors de son dossier refusé", P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr}','${P1}','id_card','${C1}/x.jpg','image/jpeg',1000)`, /row-level security/);
ok("le prestataire ne voit pas les documents des autres", (await as(P2, `select id from verification_documents`)).rows.length === 0);
ok("le modérateur voit les documents", (await as(MOD, `select id from verification_documents`)).rows.length === 1);
ok("le gestionnaire (manager) ne voit PAS les documents", (await as(MGR, `select id from verification_documents`)).rows.length === 0);
await fails("un prestataire ne peut pas s'auto-approuver", P1, `select admin_review_verification('${vr}','approve','ok')`, /Non autorisé/);
await as(MOD, `select admin_review_verification('${vr}','approve','Pièce lisible, identité conforme')`);
ok("niveau B (vérifié) attribué après contrôle manuel", (await su(`select trust_level from providers where id='${PR1}'`)).rows[0].trust_level === "verified");
ok("historique de vérification (submitted + approve)", (await su(`select count(*)::int c from verification_history where verification_request_id='${vr}'`)).rows[0].c === 2);
await fails("« recommandé » refusé tant que les critères ne sont pas remplis", MOD, `select admin_set_trust_level('${PR1}','recommended','test')`, /Critères|niveau 3/);
await fails("PR2 (non vérifié) ne peut pas être promu vérifié directement", MOD, `select admin_set_trust_level('${PR2}','verified','test')`, /Téléphone non vérifié|vérification/);

console.log("\n── Vérification en 3 niveaux ──");
ok("niveau 1 validé après approbation", (await su(`select verification_level l from providers where id='${PR1}'`)).rows[0].l === 1);
await fails("un prestataire ne peut pas modifier son niveau", P1, `update providers set verification_level=3 where id='${PR1}'`, /protégé/);
const vr2 = (await as(P1, `insert into verification_requests(user_id,provider_id,level) values ('${P1}','${PR1}',3) returning id`)).rows[0];
ok("le niveau demandé est forcé au niveau suivant (2), même si 3 est demandé", (await su(`select level l from verification_requests where id='${vr2.id}'`)).rows[0].l === 2);
await fails("niveau 2 : un selfie est refusé", P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr2.id}','${P1}','selfie','${P1}/${vr2.id}/s.jpg','image/jpeg',1000)`, /niveau 2/);
await fails("niveau 2 : approbation sans document légal refusée", MOD, `select admin_review_verification('${vr2.id}','approve','ok')`, /niveau 2/);
await as(P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr2.id}','${P1}','business_register','${P1}/${vr2.id}/rc.pdf','application/pdf',1000)`);
await as(MOD, `select admin_review_verification('${vr2.id}','approve','Registre conforme')`);
ok("niveau 2 validé", (await su(`select verification_level l from providers where id='${PR1}'`)).rows[0].l === 2);
const vr3 = (await as(P1, `insert into verification_requests(user_id,provider_id) values ('${P1}','${PR1}') returning id`)).rows[0];
await fails("niveau 3 : un document d'identité est refusé", P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr3.id}','${P1}','id_card','${P1}/${vr3.id}/c.jpg','image/jpeg',1000)`, /niveau 3/);
await as(P1, `insert into verification_documents(verification_request_id,user_id,doc_type,storage_path,mime_type,size_bytes) values ('${vr3.id}','${P1}','selfie','${P1}/${vr3.id}/s.jpg','image/jpeg',1000)`);
await as(MOD, `select admin_review_verification('${vr3.id}','approve','Selfie conforme')`);
ok("niveau 3 validé", (await su(`select verification_level l from providers where id='${PR1}'`)).rows[0].l === 3);
await fails("plus de demande possible après le niveau 3", P1, `insert into verification_requests(user_id,provider_id) values ('${P1}','${PR1}')`, /déjà validés/);
ok("la vue publique expose le niveau", (await as("anon", `select verification_level l from provider_public where id='${PR1}'`)).rows.length <= 1);
ok("la FAQ contient une audience pro", (await su(`select count(*)::int c from faqs where audience='pro'`)).rows[0].c >= 2);

console.log("\n── Interrupteur « offres et abonnements » (désactivé par défaut) ──");
const proofOf = async (u) => { const path = `${u}/payment-proofs/${Math.random().toString(36).slice(2)}.png`; await su(`insert into storage.objects(bucket_id,name,owner) values ('private-documents',$1,$2)`, [path, u]); return path; };
const PRF2 = await proofOf(P2), PRF1 = await proofOf(P1);
await su(`update site_settings set value='"https://pay.exemple.com/premium"'::jsonb where key='payment_link_premium'`);
await su(`update site_settings set value='"https://pay.exemple.com/promo"'::jsonb where key='payment_link_promotion'`);
ok("par défaut : offres désactivées (visible des anonymes)", (await as("anon", `select subscriptions_enabled() v`)).rows[0].v === false);
await fails("offres coupées : un prestataire ne peut pas demander un abonnement", P2, `select provider_request_subscription('MM-OFF', '${PRF2}')`, /ne sont pas activ/);
await fails("offres coupées : une promotion est refusée", P1, `select provider_request_promotion('${PLOMB}', null, 2, 'MM-OFF', '${PRF1}')`, /ne sont pas activ/);
await fails("offres coupées : insertion directe d'un paiement refusée", P2, `insert into payments(provider_id,user_id,purpose,plan_code,amount_fcfa) select id,user_id,'subscription','premium',2000 from providers where user_id='${P2}'`, /ne sont pas activ|row-level|permission/i);
await as(MGR, `update site_settings set value='true'::jsonb where key='subscriptions_enabled'`);
ok("un gestionnaire ne peut pas activer les offres", (await as("anon", `select subscriptions_enabled() v`)).rows[0].v === false);
await as(P2, `update site_settings set value='true'::jsonb where key='subscriptions_enabled'`);
ok("un prestataire ne peut pas activer les offres", (await as("anon", `select subscriptions_enabled() v`)).rows[0].v === false);
await as(SUP, `update site_settings set value='true'::jsonb where key='subscriptions_enabled'`);
ok("le super administrateur peut activer les offres", (await as("anon", `select subscriptions_enabled() v`)).rows[0].v === true);

console.log("\n── Double authentification obligatoire du personnel (aal2) ──");
ok("super_admin sans 2FA (aal1) : aucun privilège (auth_role = null)", (await as(SUP, `select auth_role() r`, undefined, 'aal1')).rows[0].r === null);
ok("super_admin avec 2FA (aal2) : privilèges conservés", (await as(SUP, `select auth_role() r`)).rows[0].r === 'super_admin');
await fails("modérateur sans 2FA : suspension refusée", MOD, `select admin_set_user_status('${C1}','suspend','test',null,1)`, /Non autorisé|autoris/i, 'aal1');
ok("modérateur sans 2FA : ne voit pas les profils des autres", (await as(MOD, `select count(*)::int n from profiles where id <> '${MOD}'`, undefined, 'aal1')).rows[0].n === 0);
ok("un prestataire n'est pas affecté (aal1 suffit)", (await as(P2, `select auth_role() r`, undefined, 'aal1')).rows[0].r === 'provider');

console.log("\n── Abonnements : un paiement ne donne JAMAIS le badge ──");
await fails("un client ne peut pas souscrire", C1, `select provider_request_subscription('MM123', 'x')`, /Réservé aux prestataires/);
await fails("ancienne signature : contournement de la capture refusé", P2, `select provider_request_subscription('MM-REF-42')`, /capture/);
await fails("sans capture : refusé", P2, `select provider_request_subscription('MM-REF-42', '')`, /capture/);
await fails("capture d'un autre utilisateur : refusée", P2, `select provider_request_subscription('MM-REF-42', '${PRF1}')`, /capture/);
await fails("capture inexistante : refusée", P2, `select provider_request_subscription('MM-REF-42', '${P2}/payment-proofs/fantome.png')`, /pas été reçue/);
await su(`update site_settings set value='""'::jsonb where key='payment_link_premium'`);
await fails("lien Premium vide : paiement bloqué", P2, `select provider_request_subscription('MM-REF-42', '${PRF2}')`, /pas encore disponible/);
await su(`update site_settings set value='"https://pay.exemple.com/premium"'::jsonb where key='payment_link_premium'`);
const pay = (await as(P2, `select provider_request_subscription('MM-REF-42', '${PRF2}') id`)).rows[0].id;
ok("la capture est rattachée au paiement", (await su(`select proof_path from payments where id=$1`, [pay])).rows[0].proof_path === PRF2);
ok("paiement Premium créé au prix de l'offre (2000 FCFA)", (await su(`select amount_fcfa from payments where id=$1`, [pay])).rows[0].amount_fcfa === 2000);
await fails("un modérateur ne peut pas confirmer un paiement", MOD, `select admin_review_payment('${pay}', true, '')`, /Non autorisé/);
await fails("le prestataire ne peut pas se confirmer lui-même", P2, `select admin_review_payment('${pay}', true, '')`, /Non autorisé/);
ok("avant confirmation : pas Premium", (await su(`select provider_is_premium('${PR2}') p`)).rows[0].p === false);
await as(MGR, `select admin_review_payment('${pay}', true, 'Reçu Mobile Money vérifié')`);
ok("après confirmation : Premium actif", (await su(`select provider_is_premium('${PR2}') p`)).rows[0].p === true);
ok("facture numérotée CC-AAAA-000001", /^CC-\d{4}-000001$/.test((await su(`select invoice_number n from payments where id=$1`, [pay])).rows[0].n));
ok("Premium ≠ vérifié : trust_level reste « registered »", (await su(`select trust_level from providers where id='${PR2}'`)).rows[0].trust_level === "registered");
ok("la vue publique indique is_premium sans changer le badge", (await as("anon", `select is_premium, trust_level from provider_public where id='${PR2}'`)).rows[0].trust_level === "registered");
await fails("le prestataire ne peut pas modifier un prix d'offre", P2, `select admin_update_plan('premium','Premium',1,true)`, /Non autorisé/);
await as(MGR, `select admin_update_plan('premium','Premium',2500,true)`);
ok("prix modifiable par le gestionnaire", (await su(`select price_fcfa from plans where code='premium'`)).rows[0].price_fcfa === 2500);
await as(MGR, `select admin_update_plan('premium','Premium',2000,true)`);
const promo = (await as(P1, `select provider_request_promotion('${PLOMB}', null, 2, 'MM-9', '${PRF1}') id`)).rows[0].id;
ok("promotion 2 semaines = 1000 FCFA", (await su(`select amount_fcfa from payments where id=$1`, [promo])).rows[0].amount_fcfa === 1000);

console.log("\n── Recherche ──");
const q = async (args) => (await as("anon", `select * from search_providers(${args})`)).rows;
ok("recherche par mot-clé « plomb »", (await q(`p_q => 'plomb'`)).length === 1);
ok("recherche insensible aux accents (« téléphone » ~ « telephone »)", (await q(`p_q => 'coiffeuse a domicile'`)).length === 1);
ok("filtre catégorie parente (Bâtiment)", (await q(`p_category => '${BAT}'`)).length === 1);
ok("filtre vérifiés uniquement", (await q(`p_verified_only => true`)).every((r) => r.trust_level !== "registered"));
ok("filtre note minimale 4", (await q(`p_min_rating => 4`)).length === 1);
ok("filtre quartier/zone", (await q(`p_zone => ${zone}`)).length === 2);
ok("injection dans la recherche neutralisée", (await q(`p_q => '%'' or 1=1 --'`)).length === 0);
ok("total_count fourni", Number((await q(`p_limit => 1`))[0].total_count) === 2);

console.log("\n── Signalements, sanctions, contestations ──");
await fails("auto-signalement refusé", P1, `insert into reports(reporter_id,target_type,target_id,reason,details) values ('${P1}','provider','${PR1}','scam_attempt','Je me signale moi-même pour tester')`, /vous-même/);
const rep = (await as(C2, `insert into reports(reporter_id,target_type,target_id,reason,details) values ('${C2}','provider','${PR1}','scam_attempt','Il a demandé un paiement à l''avance puis a disparu.') returning id, status`)).rows[0];
ok("signalement → dossier ouvert", rep.status === "open");
ok("le modérateur est notifié", (await su(`select count(*)::int c from notifications where user_id=$1 and type='report'`, [MOD])).rows[0].c >= 1);
ok("le plaignant voit son dossier, pas C1", (await as(C2, `select id from reports`)).rows.length === 1 && (await as(C1, `select id from reports`)).rows.length === 0);
await fails("clore un dossier sans décision motivée refusé", MOD, `select admin_update_report('${rep.id}','resolved','','')`, /décision motivée/);
await fails("un client ne peut pas traiter un signalement", C1, `select admin_update_report('${rep.id}','in_review','','x')`, /Non autorisé/);
await as(MOD, `select admin_update_report('${rep.id}','in_review','','Prise en charge')`);
await fails("suspension sans justification refusée", MOD, `select admin_set_user_status('${P1}','suspend','court','${rep.id}',7)`, /justification/);
await fails("un modérateur ne peut pas sanctionner un super admin", MOD, `select admin_set_user_status('${SUP}','ban','Motif assez long pour passer','${rep.id}')`, /super administrateur/);
await as(MOD, `select admin_set_user_status('${P1}','suspend','Preuves de tentative d''escroquerie fournies par plusieurs clients','${rep.id}',7)`);
ok("compte suspendu", (await su(`select status from profiles where id=$1`, [P1])).rows[0].status === "suspended");
ok("profil suspendu retiré de la recherche publique", (await as("anon", `select id from provider_public where id='${PR1}'`)).rows.length === 0);
ok("l'utilisateur est notifié avec le motif", (await su(`select count(*)::int c from notifications where user_id=$1 and type='security'`, [P1])).rows[0].c === 1);
ok("compte suspendu : UPDATE provider = 0 ligne (rôle inactif)", (await as(P1, `update providers set headline='x' where id='${PR1}' returning id`)).rows.length === 0);
const sid = (await su(`select id from sanctions where user_id=$1`, [P1])).rows[0].id;
await fails("un tiers ne peut pas contester à la place de l'utilisateur", C1, `select submit_appeal('${sid}','Je conteste cette décision qui est injuste')`, /impossible/);
await as(P1, `select submit_appeal('${sid}','Je conteste : ces accusations sont fausses et je peux le prouver.')`);
await fails("le modérateur auteur de la sanction ne juge pas sa propre décision", MOD, `select admin_decide_appeal('${sid}', true, 'ok ok ok')`, /autre modérateur/);
await as(SUP, `select admin_decide_appeal('${sid}', true, 'Preuves fournies, accusation non établie')`);
ok("contestation acceptée → compte réactivé", (await su(`select status from profiles where id=$1`, [P1])).rows[0].status === "active");
ok("le profil réapparaît en recherche", (await as("anon", `select id from provider_public where id='${PR1}'`)).rows.length === 1);

console.log("\n── Journal d'audit & droits ──");
const logs = (await su(`select action from admin_logs`)).rows.map((r) => r.action);
for (const a of ["verification:approve","user:suspend","appeal:accepted","payment:confirmed","plan:update","report:in_review"])
  ok(`audit : ${a}`, logs.includes(a));
ok("un client ne lit pas le journal", (await as(C1, `select * from admin_logs`)).rows.length === 0);
await as(MGR, `insert into categories(slug,name) values ('test-cat','Test')`);
ok("audit automatique : création de catégorie", (await su(`select count(*)::int c from admin_logs where action='insert:categories'`)).rows[0].c === 1);
await fails("un modérateur ne peut pas gérer les catégories", MOD, `insert into categories(slug,name) values ('x','X')`, /row-level security/);
ok("UPDATE paramètres par manager = 0 ligne", (await as(MGR, `update site_settings set value='true' where key='email_enabled' returning key`)).rows.length === 0);
await fails("changement de rôle réservé au super admin", MGR, `select admin_set_role('${C2}','moderator')`, /Réservé/);
await fails("on ne peut pas modifier son propre rôle", SUP, `select admin_set_role('${SUP}','customer')`, /propre rôle/);
await as(SUP, `select admin_set_role('${C2}','moderator')`);
ok("super admin nomme un modérateur", (await su(`select role from profiles where id=$1`, [C2])).rows[0].role === "moderator");

console.log("\n── Équipe par e-mail ──");
const c2mail = (await su(`select email from auth.users where id=$1`, [C2])).rows[0].email;
await as(SUP, `select admin_set_role_by_email('${c2mail}','customer')`);
ok("retrait d'accès par e-mail", (await su(`select role from profiles where id=$1`, [C2])).rows[0].role === "customer");
await as(SUP, `select admin_set_role_by_email(upper('${c2mail}'),'manager')`);
ok("attribution par e-mail (insensible à la casse)", (await su(`select role from profiles where id=$1`, [C2])).rows[0].role === "manager");
await fails("e-mail inconnu refusé", SUP, `select admin_set_role_by_email('inconnu@exemple.com','moderator')`, /Aucun compte/);
await fails("réservé au super admin (e-mail)", MGR, `select admin_set_role_by_email('${c2mail}','super_admin')`, /Réservé/);
await fails("liste d'équipe réservée au super admin", MGR, `select * from admin_list_staff()`, /Réservé/);
ok("liste d'équipe pour le super admin", (await as(SUP, `select * from admin_list_staff()`)).rows.length >= 1);
await as(SUP, `select admin_set_role_by_email('${c2mail}','customer')`);

console.log("\n── Notifications, favoris, fonctions internes ──");
ok("notification : seul read_at modifiable", (await as(C1, `update notifications set read_at=now() where user_id='${C1}' returning id`)).rows.length >= 1);
await fails("notification : titre non modifiable", C1, `update notifications set title='hack' where user_id='${C1}'`, /permission denied/);
await fails("notify() non appelable par un utilisateur", C1, `select notify('${C1}','system','x')`, /permission denied/);
await fails("rate_limit_hit non appelable par un utilisateur", C1, `select rate_limit_hit('k',1,60)`, /permission denied/);
ok("rate limit : 3 essais autorisés puis blocage (service)", await (async () => {
  const r = []; for (let i = 0; i < 4; i++) r.push((await as("service", `select rate_limit_hit('login:1.2.3.4',3,60) a`)).rows[0].a); return JSON.stringify(r) === "[true,true,true,false]"; })());
ok("favori : un client peut ajouter un pro public", (await as(C1, `insert into favorites(customer_id,provider_id) values ('${C1}','${PR1}') returning provider_id`)).rows.length === 1);
await fails("favori au nom d'un autre refusé", C1, `insert into favorites(customer_id,provider_id) values ('${C2}','${PR1}')`, /row-level security/);
ok("détection d'anomalies exécutable (service)", typeof (await as("service", `select run_anomaly_detection() n`)).rows[0].n === "number");
await su(`select record_profile_view('${PR1}','abc')`); await su(`select record_profile_view('${PR1}','abc')`); await su(`select record_profile_view('${PR1}','def')`);
ok("vues dédoublonnées par visiteur/jour (2 vues, pas 3)", (await su(`select view_count from providers where id='${PR1}'`)).rows[0].view_count === 2);
ok("contact_events : le client journalise un contact", (await as(C1, `insert into contact_events(customer_id,provider_id,channel) values ('${C1}','${PR1}','whatsapp') returning id`)).rows.length === 1);
ok("témoignage refusé sans prestation terminée (C2)", await (async () => { try { await as(C2, `insert into testimonials(author_id,display_name,body) values ('${C2}','Jean M.','Un très bon service, je recommande vivement.')`); return false; } catch { return true; } })());
ok("témoignage accepté pour client ayant une prestation terminée (C1)", (await as(C1, `insert into testimonials(author_id,display_name,body) values ('${C1}','Marie K.','Prestation rapide et soignée, je recommande.') returning status`)).rows[0].status === "pending");
ok("témoignage non public tant que non approuvé", (await as("anon", `select * from testimonials_public`)).rows.length === 0);

console.log("\n" + results.join("\n"));
console.log(`\nRésultat : ${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
