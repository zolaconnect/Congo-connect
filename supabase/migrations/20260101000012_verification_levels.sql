-- CONGO CONNECT — Migration 12 : vérification des professionnels en 3 niveaux + FAQ par public
-- Niveau 1 : pièce d'identité (CNI, passeport, permis, NUI)
-- Niveau 2 : registre de commerce ou autre document légal
-- Niveau 3 : selfie
-- Les niveaux sont séquentiels et attribués uniquement après contrôle manuel. Jamais achetables.
-- Migration non destructive : ajoute des colonnes/contraintes, redéfinit des fonctions.

-- ── Colonnes ────────────────────────────────────────────────────────────
alter table public.providers
  add column if not exists verification_level smallint not null default 0 check (verification_level between 0 and 3);
alter table public.verification_requests
  add column if not exists level smallint not null default 1 check (level between 1 and 3);

-- Types de documents acceptés (ajout de « nui » et « business_register »)
alter table public.verification_documents drop constraint if exists verification_documents_doc_type_check;
alter table public.verification_documents add constraint verification_documents_doc_type_check
  check (doc_type in ('id_card','passport','driver_license','nui','business_register','business_proof','other','selfie'));

-- Documents attendus par niveau
create or replace function public.verification_doc_types(p_level smallint) returns text[]
language sql immutable set search_path = public as $$
  select case p_level
    when 1 then array['id_card','passport','driver_license','nui']
    when 2 then array['business_register','business_proof','other']
    when 3 then array['selfie']
    else array[]::text[] end
$$;

-- Rétro-compatibilité : les professionnels déjà « vérifiés » ont validé le niveau 1
update public.providers set verification_level = 1 where trust_level in ('verified','recommended') and verification_level = 0;

-- ── Garde : verification_level n'est modifiable que par les RPC d'administration ──
create or replace function public.guard_provider_level() returns trigger language plpgsql set search_path = public as $$
begin
  if public._guard_off() then return new; end if;
  if tg_op = 'INSERT' then
    new.verification_level := 0;
  elsif new.verification_level is distinct from old.verification_level then
    raise exception 'Modification de champ protégé refusée' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists providers_level_guard on public.providers;
create trigger providers_level_guard before insert or update on public.providers
  for each row execute function public.guard_provider_level();

-- ── Demande : le niveau est toujours le niveau suivant (séquentiel) ──────
create or replace function public.guard_verification_request() returns trigger language plpgsql
security definer set search_path = public as $$
declare v_level smallint;
begin
  if public._guard_off() then return new; end if;
  select verification_level into v_level from public.providers where id = new.provider_id;
  if v_level is null then raise exception 'Prestataire introuvable'; end if;
  if v_level >= 3 then raise exception 'Tous les niveaux de vérification sont déjà validés'; end if;
  new.level := v_level + 1;
  return new;
end $$;
drop trigger if exists verification_requests_level_guard on public.verification_requests;
create trigger verification_requests_level_guard before insert on public.verification_requests
  for each row execute function public.guard_verification_request();

-- ── Document : le type doit correspondre au niveau de la demande ─────────
create or replace function public.guard_verification_document() returns trigger language plpgsql
security definer set search_path = public as $$
declare v_level smallint;
begin
  if public._guard_off() then return new; end if;
  select level into v_level from public.verification_requests where id = new.verification_request_id;
  if v_level is null then raise exception 'Demande introuvable'; end if;
  if not (new.doc_type = any (public.verification_doc_types(v_level))) then
    raise exception 'Ce type de document ne correspond pas au niveau % de la vérification', v_level;
  end if;
  return new;
end $$;
drop trigger if exists verification_documents_type_guard on public.verification_documents;
create trigger verification_documents_type_guard before insert on public.verification_documents
  for each row execute function public.guard_verification_document();

revoke execute on function public.guard_verification_request() from public, anon, authenticated;
revoke execute on function public.guard_verification_document() from public, anon, authenticated;
revoke execute on function public.guard_provider_level() from public, anon, authenticated;

-- ── Niveau de confiance (jamais lié à un paiement) ───────────────────────
create or replace function public._set_trust(p_provider uuid, p_level trust_level, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.providers;
begin
  select * into v from public.providers where id = p_provider for update;
  if not found then raise exception 'Prestataire introuvable'; end if;

  if p_level in ('verified','recommended') and v.verification_level < 1 then
    raise exception 'Aucune vérification d''identité approuvée';
  end if;
  if p_level = 'recommended' then
    if v.verification_level < 3 then raise exception 'Le niveau 3 de vérification est requis pour être recommandé'; end if;
    if v.documented_count < public.setting_int('recommended_min_documented', 3)
       or v.rating_count < public.setting_int('recommended_min_reviews', 3)
       or v.rating_avg < public.setting_num('recommended_min_rating', 4.0) then
      raise exception 'Critères « recommandé » non remplis (prestations documentées: %, avis: %, note: %)', v.documented_count, v.rating_count, v.rating_avg;
    end if;
  end if;
  if p_level = 'registered' and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Motif requis pour rétrograder'; end if;

  perform set_config('app.bypass_guard', 'on', true);
  update public.providers
     set trust_level = p_level,
         verification_level = case when p_level = 'registered' then 0 else verification_level end
   where id = p_provider;
  perform set_config('app.bypass_guard', 'off', true);
  perform public.notify(v.user_id, 'verification', 'Votre niveau de confiance a changé',
    case p_level when 'verified' then 'Profil vérifié' when 'recommended' then 'Professionnel recommandé' else 'Profil inscrit' end, '/espace-prestataire/verification');
  perform public._log_admin('trust:' || p_level, 'provider', p_provider::text, jsonb_build_object('note', p_note));
end $$;

create or replace function public.admin_review_verification(p_request uuid, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.verification_requests; v_trust trust_level;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v from public.verification_requests where id = p_request for update;
  if not found or v.status not in ('pending','needs_info') then raise exception 'Demande introuvable ou déjà traitée'; end if;
  if p_decision not in ('approve','reject','needs_info') then raise exception 'Décision inconnue'; end if;
  if p_decision <> 'approve' and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Une explication est requise'; end if;

  if p_decision = 'approve' then
    if not exists (select 1 from public.verification_documents
                    where verification_request_id = p_request and doc_type = any (public.verification_doc_types(v.level))) then
      raise exception 'Aucun document requis pour le niveau % n''a été fourni', v.level;
    end if;
  end if;

  update public.verification_requests
     set status = case p_decision when 'approve' then 'approved'::verification_status when 'reject' then 'rejected'::verification_status else 'needs_info'::verification_status end,
         reviewer_id = auth.uid(), reviewer_note = nullif(trim(p_note), ''),
         decided_at = case when p_decision = 'needs_info' then null else now() end
   where id = p_request;
  insert into public.verification_history(verification_request_id, actor_id, action, note) values (p_request, auth.uid(), p_decision, nullif(trim(p_note), ''));

  if p_decision = 'approve' then
    perform set_config('app.bypass_guard', 'on', true);
    update public.providers set verification_level = greatest(verification_level, v.level) where id = v.provider_id;
    perform set_config('app.bypass_guard', 'off', true);
    select trust_level into v_trust from public.providers where id = v.provider_id;
    if v_trust = 'registered' then
      perform public._set_trust(v.provider_id, 'verified', 'Niveau ' || v.level || ' contrôlé manuellement');
    else
      perform public.notify(v.user_id, 'verification', 'Vérification niveau ' || v.level || ' approuvée', 'Votre document a été contrôlé.', '/espace-prestataire/verification');
    end if;
  else
    perform public.notify(v.user_id, 'verification',
      case p_decision when 'reject' then 'Vérification refusée' else 'Informations complémentaires demandées' end, trim(p_note), '/espace-prestataire/verification');
  end if;
  perform public._log_admin('verification:' || p_decision, 'verification_request', p_request::text, jsonb_build_object('note', p_note, 'level', v.level));
end $$;

-- ── Vue publique : ajout du niveau (colonne ajoutée en fin de vue) ───────
create or replace view public.provider_public with (security_invoker = false) as
select
  p.id, p.slug, p.business_name, p.headline, p.bio,
  p.category_id, c.slug as category_slug, c.name as category_name, c.image as category_image,
  p.skills, p.zone_id, z.name as zone_name, z.city as city, p.quartier, p.intervention_zone_ids,
  p.price_from, p.price_to, p.price_unit, p.availability, p.trust_level,
  p.rating_avg, p.rating_count, p.documented_count, p.view_count,
  (select pi.image_path from public.portfolio_items pi where pi.provider_id = p.id order by pi.sort_order, pi.created_at limit 1) as cover_path,
  pr.avatar_url,
  (pr.phone_verified_at is not null) as phone_verified,
  public.provider_is_premium(p.id) as is_premium,
  exists (select 1 from public.promotions pm where pm.provider_id = p.id and pm.status = 'active' and pm.ends_at > now()) as is_promoted,
  p.is_demo, p.created_at,
  p.verification_level
from public.providers p
join public.profiles pr on pr.id = p.user_id and pr.status = 'active'
left join public.categories c on c.id = p.category_id
left join public.zones z on z.id = p.zone_id
where p.listing_status = 'published';

-- ── FAQ : public visé (client / professionnel) ───────────────────────────
alter table public.faqs add column if not exists audience text not null default 'client' check (audience in ('client','pro'));

-- Contenu réorganisé : les questions propres aux professionnels quittent le site client
update public.faqs set audience = 'pro' where question in ('Comment devenir prestataire ?', 'Un abonnement payant donne-t-il le badge « vérifié » ?');
update public.faqs set question = 'Que signifient les badges de confiance ?',
  answer = 'Chaque professionnel peut être contrôlé par notre équipe sur trois niveaux : pièce d''identité, document légal d''activité, puis selfie. Le badge affiche le niveau atteint. Il est attribué uniquement après un contrôle manuel et ne s''achète jamais. Prenez toujours le temps de comparer les profils et les avis.'
 where question = 'Comment sont vérifiés les professionnels ?';
update public.faqs set is_published = false where question = 'Que faire en cas d''arnaque ou de comportement suspect ?';

insert into public.faqs(question, answer, sort_order, audience)
select q, a, o, 'pro' from (values
  ('Comment obtenir le badge de vérification ?', 'La vérification se fait en trois niveaux, depuis votre espace, rubrique Vérification. Niveau 1 : carte d''identité, passeport, permis de conduire ou NUI. Niveau 2 : registre de commerce ou autre document légal d''activité. Niveau 3 : un selfie. Chaque niveau est examiné manuellement et vous êtes notifié de la décision.', 10),
  ('Mes documents sont-ils visibles publiquement ?', 'Non. Vos pièces sont stockées dans un espace privé, consultables uniquement par les modérateurs habilités. Chaque consultation est journalisée. Seul le niveau atteint apparaît sur votre profil.', 11)
) as t(q, a, o)
where not exists (select 1 from public.faqs f where f.question = t.q);
