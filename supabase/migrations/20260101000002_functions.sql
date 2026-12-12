-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 2/5 : fonctions, triggers de sécurité, RPC métier
-- Principe : toute action sensible (sanction, vérification, paiement, avis, propositions)
-- passe par une fonction SECURITY DEFINER qui vérifie l'autorisation EN BASE et écrit
-- le journal d'audit dans la même transaction.
-- ════════════════════════════════════════════════════════════════════════

create sequence if not exists public.invoice_seq start 1;

-- ── Aides d'autorisation ───────────────────────────────────────────────
create or replace function public.auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() in ('moderator','manager','super_admin'), false)
$$;
create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() in ('moderator','super_admin'), false)
$$;
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() in ('manager','super_admin'), false)
$$;
create or replace function public.is_super() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.auth_role() = 'super_admin', false)
$$;

create or replace function public.setting_int(p_key text, p_default int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::int from public.site_settings where key = p_key), p_default)
$$;
create or replace function public.setting_num(p_key text, p_default numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::numeric from public.site_settings where key = p_key), p_default)
$$;

create or replace function public.provider_is_premium(p_provider uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.subscriptions
                 where provider_id = p_provider and plan_code = 'premium'
                   and status = 'active' and expires_at > now())
$$;

-- ── Journal d'audit & notifications (internes) ─────────────────────────
create or replace function public._log_admin(p_action text, p_type text, p_id text, p_details jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into public.admin_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), p_action, p_type, p_id, coalesce(p_details, '{}'::jsonb))
$$;

create or replace function public.notify(p_user uuid, p_type text, p_title text, p_body text default '', p_link text default null)
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_pref boolean; v_email text; v_enabled boolean;
begin
  insert into public.notifications(user_id, type, title, body, link) values (p_user, p_type, p_title, p_body, p_link);
  select coalesce((value #>> '{}')::boolean, false) into v_enabled from public.site_settings where key = 'email_enabled';
  if coalesce(v_enabled, false) then
    select email_notifications into v_pref from public.profiles where id = p_user;
    if coalesce(v_pref, false) then
      select email into v_email from auth.users where id = p_user;
      if v_email is not null then
        insert into public.email_outbox(user_id, to_email, subject, body)
        values (p_user, v_email, p_title, p_body || case when p_link is not null then E'\n\n' || p_link else '' end);
      end if;
    end if;
  end if;
end $$;

create or replace function public._notify_role(p_roles user_role[], p_type text, p_title text, p_body text, p_link text)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.profiles where role = any(p_roles) and status = 'active' limit 30 loop
    perform public.notify(r.id, p_type, p_title, p_body, p_link);
  end loop;
end $$;

-- ── Création automatique du profil à l'inscription ─────────────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_role user_role; v_name text; v_phone text;
begin
  -- Le rôle demandé à l'inscription est LIMITÉ à customer / provider (jamais staff).
  v_role  := case when new.raw_user_meta_data->>'role' = 'provider' then 'provider'::user_role else 'customer'::user_role end;
  v_name  := left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(coalesce(new.email,'utilisateur'), '@', 1)), 120);
  v_phone := new.raw_user_meta_data->>'phone';
  if v_phone is null or v_phone !~ '^\+?[0-9 ]{8,16}$' then v_phone := null; end if;

  insert into public.profiles(id, role, full_name, phone) values (new.id, v_role, v_name, v_phone);
  if v_role = 'provider' then
    insert into public.providers(user_id, slug, business_name)
    values (new.id, left(public.slugify(v_name), 40) || '-' || substr(replace(new.id::text, '-', ''), 1, 6), greatest(v_name, 'Prestataire'));
  else
    insert into public.customers(id) values (new.id);
  end if;
  return new;
end $$;

create or replace function public.sync_auth_phone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.phone_confirmed_at is not null and new.phone is not null
     and (new.phone_confirmed_at is distinct from old.phone_confirmed_at or new.phone is distinct from old.phone) then
    perform set_config('app.bypass_guard', 'on', true);
    update public.profiles
       set phone = case when left(new.phone,1) = '+' then new.phone else '+' || new.phone end,
           phone_verified_at = new.phone_confirmed_at
     where id = new.id;
    perform set_config('app.bypass_guard', 'off', true);
  end if;
  return new;
end $$;

-- Ces triggers sont créés sur auth.users (autorisé dans les migrations Supabase).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
drop trigger if exists on_auth_user_phone on auth.users;
create trigger on_auth_user_phone after update of phone, phone_confirmed_at on auth.users for each row execute function public.sync_auth_phone();

-- ── Gardes : champs protégés (RLS ne protège pas les colonnes) ─────────
-- auth.uid() NULL = service_role / SQL direct → autorisé. Les RPC admin posent app.bypass_guard.
create or replace function public._guard_off() returns boolean language sql stable as $$
  select auth.uid() is null or coalesce(current_setting('app.bypass_guard', true), 'off') = 'on'
$$;

create or replace function public.guard_profile_update() returns trigger language plpgsql as $$
begin
  if public._guard_off() then return new; end if;
  if new.id <> old.id or new.role <> old.role or new.status <> old.status
     or new.phone_verified_at is distinct from old.phone_verified_at or new.is_demo <> old.is_demo then
    raise exception 'Modification de champ protégé refusée' using errcode = '42501';
  end if;
  if new.phone is distinct from old.phone then new.phone_verified_at := null; end if;  -- un nouveau numéro doit être revérifié
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile_update();

create or replace function public.guard_provider_write() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if not public._guard_off() then
      new.trust_level := 'registered'; new.rating_avg := 0; new.rating_count := 0;
      new.documented_count := 0; new.view_count := 0; new.is_demo := false;
      if new.listing_status = 'hidden' then new.listing_status := 'draft'; end if;
    end if;
    return new;
  end if;
  if public._guard_off() then return new; end if;
  if new.user_id <> old.user_id or new.slug <> old.slug or new.trust_level <> old.trust_level
     or new.rating_avg <> old.rating_avg or new.rating_count <> old.rating_count
     or new.documented_count <> old.documented_count or new.view_count <> old.view_count
     or new.is_demo <> old.is_demo then
    raise exception 'Modification de champ protégé refusée' using errcode = '42501';
  end if;
  if old.listing_status = 'hidden' and new.listing_status <> 'hidden' then
    raise exception 'Ce profil a été masqué par la modération' using errcode = '42501';
  end if;
  if new.listing_status = 'hidden' and old.listing_status <> 'hidden' then
    raise exception 'Seule la modération peut masquer un profil' using errcode = '42501';
  end if;
  if new.listing_status = 'published' and old.listing_status <> 'published' then
    if new.category_id is null or new.zone_id is null or char_length(new.bio) < 30 or char_length(trim(new.business_name)) < 2 then
      raise exception 'Profil incomplet : catégorie, zone et présentation (30 caractères min.) sont requis pour publier' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger providers_guard before insert or update on public.providers for each row execute function public.guard_provider_write();

create or replace function public.guard_request_write() returns trigger language plpgsql as $$
declare v_name text; v_parts text[];
begin
  if tg_op = 'INSERT' then
    if not public._guard_off() then
      new.status := 'open'; new.moderation := 'visible'; new.accepted_proposal_id := null;
      new.completed_at := null; new.report_count := 0;
    end if;
    select full_name into v_name from public.profiles where id = new.customer_id;
    v_parts := regexp_split_to_array(trim(coalesce(v_name, '')), '\s+');
    new.customer_display_name := case
      when coalesce(array_length(v_parts, 1), 0) >= 2 then v_parts[1] || ' ' || upper(left(v_parts[array_length(v_parts,1)], 1)) || '.'
      when coalesce(array_length(v_parts, 1), 0) = 1 and v_parts[1] <> '' then v_parts[1]
      else 'Client' end;
    return new;
  end if;
  if public._guard_off() then return new; end if;
  if new.customer_id <> old.customer_id or new.status <> old.status or new.moderation <> old.moderation
     or new.accepted_proposal_id is distinct from old.accepted_proposal_id
     or new.completed_at is distinct from old.completed_at or new.report_count <> old.report_count
     or new.target_provider_id is distinct from old.target_provider_id
     or new.customer_display_name <> old.customer_display_name then
    raise exception 'Modification de champ protégé refusée' using errcode = '42501';
  end if;
  if old.status <> 'open' then
    raise exception 'Une demande en cours ou terminée ne peut plus être modifiée' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger requests_guard before insert or update on public.service_requests for each row execute function public.guard_request_write();

create or replace function public.guard_proposal_write() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if not public._guard_off() then new.status := 'pending'; end if;
    return new;
  end if;
  if public._guard_off() then return new; end if;
  if new.request_id <> old.request_id or new.provider_id <> old.provider_id then
    raise exception 'Modification de champ protégé refusée' using errcode = '42501';
  end if;
  if new.status <> old.status and not (old.status = 'pending' and new.status = 'withdrawn') then
    raise exception 'Transition de statut non autorisée' using errcode = '42501';
  end if;
  if old.status <> 'pending' and new.status = old.status then
    raise exception 'Une proposition traitée ne peut plus être modifiée' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger proposals_guard before insert or update on public.proposals for each row execute function public.guard_proposal_write();

create or replace function public.guard_review_insert() returns trigger language plpgsql as $$
begin
  if not public._guard_off() then new.status := 'published'; new.report_count := 0; end if;
  return new;
end $$;
create trigger reviews_guard before insert on public.reviews for each row execute function public.guard_review_insert();

-- Limite de galerie selon l'offre (gratuit / premium) — réglable dans site_settings.
create or replace function public.guard_portfolio_limit() returns trigger language plpgsql as $$
declare v_limit int; v_count int;
begin
  v_limit := case when public.provider_is_premium(new.provider_id)
                  then public.setting_int('portfolio_limit_premium', 30)
                  else public.setting_int('portfolio_limit_free', 6) end;
  select count(*) into v_count from public.portfolio_items where provider_id = new.provider_id;
  if v_count >= v_limit then
    raise exception 'Limite de % photos atteinte pour votre offre', v_limit using errcode = '23514';
  end if;
  return new;
end $$;
create trigger portfolio_limit before insert on public.portfolio_items for each row execute function public.guard_portfolio_limit();

-- ── Avis : agrégats de réputation ──────────────────────────────────────
create or replace function public.refresh_provider_rating(p_provider uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.bypass_guard', 'on', true);
  update public.providers p set
    rating_count = coalesce(s.c, 0),
    rating_avg   = coalesce(round(s.a, 2), 0)
  from (select count(*) c, avg(rating) a from public.reviews where provider_id = p_provider and status = 'published') s
  where p.id = p_provider;
  perform set_config('app.bypass_guard', 'off', true);
end $$;

create or replace function public.trg_reviews_after() returns trigger language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if tg_op = 'DELETE' then
    perform public.refresh_provider_rating(old.provider_id); return old;
  end if;
  perform public.refresh_provider_rating(new.provider_id);
  if tg_op = 'INSERT' then
    select user_id into v_user from public.providers where id = new.provider_id;
    perform public.notify(v_user, 'review', 'Nouvel avis reçu', 'Un client a évalué votre prestation (' || new.rating || '/5).', '/espace-prestataire');
  end if;
  return new;
end $$;
create trigger reviews_after after insert or update or delete on public.reviews for each row execute function public.trg_reviews_after();

-- ── Notifications automatiques ─────────────────────────────────────────
create or replace function public.trg_request_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if new.target_provider_id is not null then
    for r in select user_id from public.providers where id = new.target_provider_id and listing_status = 'published' loop
      perform public.notify(r.user_id, 'new_request', 'Demande directe reçue', new.title, '/espace-prestataire/demandes/' || new.id);
    end loop;
  else
    for r in
      select p.user_id
      from public.providers p
      join public.profiles pr on pr.id = p.user_id and pr.status = 'active'
      left join public.categories pc on pc.id = p.category_id
      left join public.categories rc on rc.id = new.category_id
      where p.listing_status = 'published'
        and p.user_id <> new.customer_id
        and (p.category_id = new.category_id or pc.parent_id = new.category_id or rc.parent_id = p.category_id)
        and (new.zone_id is null or p.zone_id is null or p.zone_id = new.zone_id or new.zone_id = any(p.intervention_zone_ids))
      order by p.created_at desc limit 50
    loop
      perform public.notify(r.user_id, 'new_request', 'Nouvelle demande dans votre domaine', new.title, '/espace-prestataire/demandes/' || new.id);
    end loop;
  end if;
  return new;
end $$;
create trigger requests_notify after insert on public.service_requests for each row execute function public.trg_request_notify();

create or replace function public.trg_proposal_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare v_cust uuid; v_title text; v_name text;
begin
  select customer_id, title into v_cust, v_title from public.service_requests where id = new.request_id;
  select business_name into v_name from public.providers where id = new.provider_id;
  perform public.notify(v_cust, 'new_proposal', 'Nouvelle proposition reçue', v_name || ' a répondu à « ' || v_title || ' »', '/espace-client/demandes/' || new.request_id);
  return new;
end $$;
create trigger proposals_notify after insert on public.proposals for each row execute function public.trg_proposal_notify();

-- ── Signalements ───────────────────────────────────────────────────────
create or replace function public.trg_report_before() returns trigger language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  v_user := case new.target_type
    when 'provider' then (select user_id from public.providers where id = new.target_id)
    when 'user'     then (select id from public.profiles where id = new.target_id)
    when 'review'   then (select reviewer_id from public.reviews where id = new.target_id)
    when 'request'  then (select customer_id from public.service_requests where id = new.target_id)
    when 'service'  then (select p.user_id from public.services s join public.providers p on p.id = s.provider_id where s.id = new.target_id)
  end;
  if v_user is null then raise exception 'Cible du signalement introuvable' using errcode = '23503'; end if;
  if v_user = new.reporter_id then raise exception 'Vous ne pouvez pas vous signaler vous-même' using errcode = '23514'; end if;
  new.target_user_id := v_user;
  if not public._guard_off() then
    new.status := 'open'; new.assigned_to := null; new.decision := null; new.decision_note := null; new.resolved_at := null;
  end if;
  return new;
end $$;
create trigger reports_before before insert on public.reports for each row execute function public.trg_report_before();

create or replace function public.trg_report_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.target_type = 'review'  then update public.reviews          set report_count = report_count + 1 where id = new.target_id; end if;
  if new.target_type = 'request' then
    perform set_config('app.bypass_guard', 'on', true);
    update public.service_requests set report_count = report_count + 1 where id = new.target_id;
    perform set_config('app.bypass_guard', 'off', true);
  end if;
  insert into public.report_events(report_id, actor_id, action, note) values (new.id, new.reporter_id, 'created', null);
  perform public._notify_role(array['moderator','super_admin']::user_role[], 'report', 'Nouveau signalement', new.reason::text, '/admin/signalements/' || new.id);
  return new;
end $$;
create trigger reports_after after insert on public.reports for each row execute function public.trg_report_after();

-- ── Vérification : historique à la soumission ──────────────────────────
create or replace function public.trg_verif_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.verification_history(verification_request_id, actor_id, action, note) values (new.id, new.user_id, 'submitted', new.user_note);
  perform public._notify_role(array['moderator','super_admin']::user_role[], 'verification', 'Nouvelle demande de vérification', 'Un prestataire attend un contrôle d''identité.', '/admin/verifications/' || new.id);
  return new;
end $$;
create trigger verif_after after insert on public.verification_requests for each row execute function public.trg_verif_after();

-- ── Audit automatique des tables de contenu gérées par l'administration ─
create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
declare v_row jsonb; v_id text;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  v_row := to_jsonb(coalesce(new, old));
  v_id  := coalesce(v_row->>'id', v_row->>'key', v_row->>'code');
  insert into public.admin_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op) || ':' || tg_table_name, tg_table_name, v_id,
          jsonb_build_object('new', case when tg_op <> 'DELETE' then v_row end, 'old', case when tg_op <> 'INSERT' then to_jsonb(old) end));
  return coalesce(new, old);
end $$;
create trigger audit_categories   after insert or update or delete on public.categories   for each row execute function public.audit_trigger();
create trigger audit_faqs         after insert or update or delete on public.faqs         for each row execute function public.audit_trigger();
create trigger audit_testimonials after update or delete           on public.testimonials for each row execute function public.audit_trigger();
create trigger audit_settings     after insert or update or delete on public.site_settings for each row execute function public.audit_trigger();
create trigger audit_zones        after insert or update or delete on public.zones        for each row execute function public.audit_trigger();

-- ════════════════════════════════════════════════════════════════════════
-- RPC — flux demandes / propositions / avis
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.accept_proposal(p_proposal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_req public.service_requests; v_prop public.proposals; v_puser uuid;
begin
  select * into v_prop from public.proposals where id = p_proposal for update;
  if not found then raise exception 'Proposition introuvable'; end if;
  select * into v_req from public.service_requests where id = v_prop.request_id for update;
  if v_req.customer_id <> auth.uid() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if v_req.status <> 'open' then raise exception 'Cette demande n''est plus ouverte'; end if;
  if v_prop.status <> 'pending' then raise exception 'Cette proposition n''est plus disponible'; end if;

  perform set_config('app.bypass_guard', 'on', true);
  update public.proposals set status = 'accepted' where id = p_proposal;
  update public.proposals set status = 'rejected' where request_id = v_req.id and id <> p_proposal and status = 'pending';
  update public.service_requests set status = 'in_progress', accepted_proposal_id = p_proposal where id = v_req.id;
  perform set_config('app.bypass_guard', 'off', true);

  select user_id into v_puser from public.providers where id = v_prop.provider_id;
  perform public.notify(v_puser, 'proposal_update', 'Votre proposition a été acceptée', v_req.title, '/espace-prestataire/propositions');
end $$;

create or replace function public.complete_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_req public.service_requests; v_prop public.proposals; v_puser uuid;
begin
  select * into v_req from public.service_requests where id = p_request for update;
  if not found or v_req.customer_id <> auth.uid() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if v_req.status <> 'in_progress' or v_req.accepted_proposal_id is null then raise exception 'La demande doit être en cours avec une proposition acceptée'; end if;
  select * into v_prop from public.proposals where id = v_req.accepted_proposal_id;

  perform set_config('app.bypass_guard', 'on', true);
  update public.service_requests set status = 'completed', completed_at = now() where id = p_request;
  update public.providers set documented_count = documented_count + 1 where id = v_prop.provider_id;
  perform set_config('app.bypass_guard', 'off', true);

  select user_id into v_puser from public.providers where id = v_prop.provider_id;
  perform public.notify(v_puser, 'proposal_update', 'Prestation marquée comme terminée', v_req.title, '/espace-prestataire/propositions');
end $$;

create or replace function public.cancel_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_req public.service_requests;
begin
  select * into v_req from public.service_requests where id = p_request for update;
  if not found or v_req.customer_id <> auth.uid() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if v_req.status not in ('open','in_progress') then raise exception 'Cette demande ne peut plus être annulée'; end if;
  perform set_config('app.bypass_guard', 'on', true);
  update public.proposals set status = 'rejected' where request_id = p_request and status in ('pending','accepted');
  update public.service_requests set status = 'cancelled' where id = p_request;
  perform set_config('app.bypass_guard', 'off', true);
end $$;

create or replace function public.can_review(p_request uuid, p_provider uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
           select 1 from public.service_requests r
           join public.proposals pr on pr.id = r.accepted_proposal_id
           where r.id = p_request and r.customer_id = auth.uid() and r.status = 'completed' and pr.provider_id = p_provider)
     and not exists (select 1 from public.providers where id = p_provider and user_id = auth.uid())
$$;

create or replace function public.can_provider_see_request(p_request uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.service_requests r
    join public.providers p on p.user_id = auth.uid()
    left join public.categories pc on pc.id = p.category_id
    left join public.categories rc on rc.id = r.category_id
    where r.id = p_request and r.moderation = 'visible'
      and (
        r.target_provider_id = p.id
        or exists (select 1 from public.proposals x where x.request_id = r.id and x.provider_id = p.id)
        or (r.target_provider_id is null and r.status = 'open' and p.listing_status = 'published'
            and (p.category_id = r.category_id or pc.parent_id = r.category_id or rc.parent_id = p.category_id))
      )
  )
$$;

-- Réactive automatiquement un compte dont la suspension à durée limitée est échue.
create or replace function public.refresh_my_status() returns account_status
language plpgsql security definer set search_path = public as $$
declare v_status account_status;
begin
  select status into v_status from public.profiles where id = auth.uid();
  if v_status = 'suspended' and not exists (
       select 1 from public.sanctions where user_id = auth.uid() and kind = 'suspension' and lifted_at is null
         and (ends_at is null or ends_at > now())) then
    perform set_config('app.bypass_guard', 'on', true);
    update public.profiles set status = 'active' where id = auth.uid();
    update public.sanctions set lifted_at = now() where user_id = auth.uid() and lifted_at is null and kind = 'suspension';
    perform set_config('app.bypass_guard', 'off', true);
    v_status := 'active';
  end if;
  return v_status;
end $$;

create or replace function public.submit_appeal(p_sanction uuid, p_message text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_message, '')) < 20 then raise exception 'Expliquez votre contestation (20 caractères min.)'; end if;
  update public.sanctions set appeal_status = 'pending', appeal_message = left(p_message, 2000)
   where id = p_sanction and user_id = auth.uid() and lifted_at is null and appeal_status = 'none';
  if not found then raise exception 'Contestation impossible pour cette sanction'; end if;
  perform public._notify_role(array['moderator','super_admin']::user_role[], 'security', 'Nouvelle contestation de sanction', left(p_message, 120), '/admin/comptes');
end $$;

-- ════════════════════════════════════════════════════════════════════════
-- RPC — administration (chaque fonction vérifie le rôle ET journalise)
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.admin_set_user_status(p_user uuid, p_action text, p_reason text, p_report uuid default null, p_days int default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_target public.profiles; v_sid uuid;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v_target from public.profiles where id = p_user for update;
  if not found then raise exception 'Compte introuvable'; end if;
  if p_user = auth.uid() then raise exception 'Vous ne pouvez pas agir sur votre propre compte'; end if;
  if v_target.role in ('moderator','manager','super_admin') and not public.is_super() then
    raise exception 'Seul un super administrateur peut sanctionner un membre de l''équipe' using errcode = '42501';
  end if;

  perform set_config('app.bypass_guard', 'on', true);
  if p_action in ('suspend','ban') then
    if char_length(coalesce(trim(p_reason), '')) < 10 then raise exception 'Une justification écrite (10 caractères min.) est obligatoire'; end if;
    insert into public.sanctions(user_id, kind, reason, report_id, issued_by, ends_at)
    values (p_user, case p_action when 'ban' then 'ban' else 'suspension' end, trim(p_reason), p_report, auth.uid(),
            case when p_action = 'suspend' and p_days is not null then now() + make_interval(days => p_days) end)
    returning id into v_sid;
    update public.profiles set status = case p_action when 'ban' then 'banned'::account_status else 'suspended'::account_status end where id = p_user;
    perform public.notify(p_user, 'security',
      case p_action when 'ban' then 'Votre compte a été banni' else 'Votre compte a été suspendu' end,
      trim(p_reason) || ' — Vous pouvez contester cette décision depuis votre espace.', '/compte-suspendu');
  elsif p_action = 'reactivate' then
    update public.sanctions set lifted_at = now(), lifted_by = auth.uid() where user_id = p_user and lifted_at is null;
    update public.profiles set status = 'active' where id = p_user;
    perform public.notify(p_user, 'security', 'Votre compte a été réactivé', coalesce(nullif(trim(p_reason), ''), 'Les restrictions sur votre compte ont été levées.'), '/');
  else
    raise exception 'Action inconnue';
  end if;
  perform set_config('app.bypass_guard', 'off', true);
  perform public._log_admin('user:' || p_action, 'profile', p_user::text, jsonb_build_object('reason', p_reason, 'report', p_report, 'days', p_days));
end $$;

create or replace function public.admin_decide_appeal(p_sanction uuid, p_accept boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_s public.sanctions;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v_s from public.sanctions where id = p_sanction for update;
  if not found or v_s.appeal_status <> 'pending' then raise exception 'Aucune contestation en attente'; end if;
  if v_s.kind = 'ban' and not public.is_super() then raise exception 'Un bannissement ne peut être réexaminé que par un super administrateur' using errcode = '42501'; end if;
  if v_s.issued_by = auth.uid() and not public.is_super() then raise exception 'Un autre modérateur doit examiner la contestation' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Motivez votre décision'; end if;

  perform set_config('app.bypass_guard', 'on', true);
  update public.sanctions set appeal_status = case when p_accept then 'accepted' else 'rejected' end, appeal_decision_note = trim(p_note) where id = p_sanction;
  if p_accept then
    update public.sanctions set lifted_at = now(), lifted_by = auth.uid() where id = p_sanction;
    update public.profiles set status = 'active' where id = v_s.user_id
      and not exists (select 1 from public.sanctions where user_id = v_s.user_id and lifted_at is null and id <> p_sanction);
  end if;
  perform set_config('app.bypass_guard', 'off', true);
  perform public.notify(v_s.user_id, 'security', case when p_accept then 'Contestation acceptée' else 'Contestation rejetée' end, trim(p_note), '/compte-suspendu');
  perform public._log_admin('appeal:' || case when p_accept then 'accepted' else 'rejected' end, 'sanction', p_sanction::text, jsonb_build_object('note', p_note));
end $$;

create or replace function public.admin_update_report(p_report uuid, p_status report_status, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_r public.reports;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v_r from public.reports where id = p_report for update;
  if not found then raise exception 'Signalement introuvable'; end if;
  if p_status in ('resolved','dismissed') and char_length(coalesce(trim(p_decision), '')) < 5 then raise exception 'Une décision motivée est requise pour clore un dossier'; end if;
  perform set_config('app.bypass_guard', 'on', true);
  update public.reports set status = p_status,
         assigned_to = coalesce(assigned_to, auth.uid()),
         decision = case when p_status in ('resolved','dismissed') then trim(p_decision) else decision end,
         decision_note = coalesce(nullif(trim(p_note), ''), decision_note),
         resolved_at = case when p_status in ('resolved','dismissed') then now() else null end
   where id = p_report;
  perform set_config('app.bypass_guard', 'off', true);
  insert into public.report_events(report_id, actor_id, action, note) values (p_report, auth.uid(), 'status:' || p_status, coalesce(nullif(trim(p_note), ''), trim(p_decision)));
  if p_status in ('resolved','dismissed') then
    perform public.notify(v_r.reporter_id, 'report', 'Votre signalement a été examiné', 'Un modérateur a traité votre signalement. Merci de contribuer à la sécurité de la plateforme.', '/espace-client/signalements');
  end if;
  perform public._log_admin('report:' || p_status, 'report', p_report::text, jsonb_build_object('decision', p_decision));
end $$;

create or replace function public.admin_moderate_content(p_type text, p_id uuid, p_hide boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if p_hide and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Motif requis'; end if;
  perform set_config('app.bypass_guard', 'on', true);
  if p_type = 'review' then
    update public.reviews set status = case when p_hide then 'hidden'::review_status else 'published'::review_status end where id = p_id returning reviewer_id into v_user;
  elsif p_type = 'service' then
    update public.services s set moderation = case when p_hide then 'hidden' else 'visible' end where s.id = p_id;
    select p.user_id into v_user from public.services s join public.providers p on p.id = s.provider_id where s.id = p_id;
  elsif p_type = 'request' then
    update public.service_requests set moderation = case when p_hide then 'hidden' else 'visible' end where id = p_id returning customer_id into v_user;
  elsif p_type = 'provider' then
    update public.providers set listing_status = case when p_hide then 'hidden'::listing_status else 'draft'::listing_status end where id = p_id returning user_id into v_user;
  else
    raise exception 'Type de contenu inconnu';
  end if;
  perform set_config('app.bypass_guard', 'off', true);
  if v_user is not null and p_hide then
    perform public.notify(v_user, 'security', 'Un de vos contenus a été masqué par la modération', trim(p_note), '/');
  end if;
  perform public._log_admin('content:' || case when p_hide then 'hide' else 'show' end, p_type, p_id::text, jsonb_build_object('note', p_note));
end $$;

-- Niveau de confiance : JAMAIS lié à un paiement. « recommended » exige des critères objectifs.
create or replace function public._set_trust(p_provider uuid, p_level trust_level, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.providers; v_phone timestamptz;
begin
  select * into v from public.providers where id = p_provider for update;
  if not found then raise exception 'Prestataire introuvable'; end if;
  select phone_verified_at into v_phone from public.profiles where id = v.user_id;

  if p_level in ('verified','recommended') then
    if v_phone is null then raise exception 'Téléphone non vérifié par OTP : niveau B impossible'; end if;
    if not exists (select 1 from public.verification_requests where provider_id = p_provider and status = 'approved') then
      raise exception 'Aucune vérification d''identité approuvée';
    end if;
  end if;
  if p_level = 'recommended' then
    if v.documented_count < public.setting_int('recommended_min_documented', 3)
       or v.rating_count < public.setting_int('recommended_min_reviews', 3)
       or v.rating_avg < public.setting_num('recommended_min_rating', 4.0) then
      raise exception 'Critères « recommandé » non remplis (prestations documentées: %, avis: %, note: %)', v.documented_count, v.rating_count, v.rating_avg;
    end if;
  end if;
  if p_level = 'registered' and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Motif requis pour rétrograder'; end if;

  perform set_config('app.bypass_guard', 'on', true);
  update public.providers set trust_level = p_level where id = p_provider;
  perform set_config('app.bypass_guard', 'off', true);
  perform public.notify(v.user_id, 'verification', 'Votre niveau de confiance a changé',
    case p_level when 'verified' then 'Identité vérifiée' when 'recommended' then 'Professionnel recommandé' else 'Profil inscrit' end, '/espace-prestataire/verification');
  perform public._log_admin('trust:' || p_level, 'provider', p_provider::text, jsonb_build_object('note', p_note));
end $$;

create or replace function public.admin_set_trust_level(p_provider uuid, p_level trust_level, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  perform public._set_trust(p_provider, p_level, p_note);
end $$;

create or replace function public.admin_review_verification(p_request uuid, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.verification_requests; v_phone timestamptz;
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v from public.verification_requests where id = p_request for update;
  if not found or v.status not in ('pending','needs_info') then raise exception 'Demande introuvable ou déjà traitée'; end if;
  if p_decision not in ('approve','reject','needs_info') then raise exception 'Décision inconnue'; end if;
  if p_decision <> 'approve' and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Une explication est requise'; end if;

  if p_decision = 'approve' then
    select phone_verified_at into v_phone from public.profiles where id = v.user_id;
    if v_phone is null then raise exception 'Le téléphone n''est pas vérifié par OTP'; end if;
    if not exists (select 1 from public.verification_documents where verification_request_id = p_request and doc_type in ('id_card','passport','driver_license')) then
      raise exception 'Aucune pièce d''identité fournie';
    end if;
  end if;

  update public.verification_requests
     set status = case p_decision when 'approve' then 'approved'::verification_status when 'reject' then 'rejected'::verification_status else 'needs_info'::verification_status end,
         reviewer_id = auth.uid(), reviewer_note = nullif(trim(p_note), ''),
         decided_at = case when p_decision = 'needs_info' then null else now() end
   where id = p_request;
  insert into public.verification_history(verification_request_id, actor_id, action, note) values (p_request, auth.uid(), p_decision, nullif(trim(p_note), ''));

  if p_decision = 'approve' then
    perform public._set_trust(v.provider_id, 'verified', 'Identité contrôlée manuellement');
  else
    perform public.notify(v.user_id, 'verification',
      case p_decision when 'reject' then 'Vérification refusée' else 'Informations complémentaires demandées' end, trim(p_note), '/espace-prestataire/verification');
  end if;
  perform public._log_admin('verification:' || p_decision, 'verification_request', p_request::text, jsonb_build_object('note', p_note));
end $$;

create or replace function public.admin_log_document_access(p_document uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  perform public._log_admin('document:view', 'verification_document', p_document::text, '{}');
end $$;

create or replace function public.admin_set_role(p_user uuid, p_role user_role) returns void
language plpgsql security definer set search_path = public as $$
declare v_cur user_role;
begin
  if not public.is_super() then raise exception 'Réservé au super administrateur' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'Vous ne pouvez pas modifier votre propre rôle'; end if;
  select role into v_cur from public.profiles where id = p_user;
  if v_cur is null then raise exception 'Compte introuvable'; end if;
  if v_cur = 'provider' or p_role = 'provider' then raise exception 'Les comptes prestataires ne peuvent pas changer de rôle'; end if;
  perform set_config('app.bypass_guard', 'on', true);
  update public.profiles set role = p_role where id = p_user;
  if p_role = 'customer' then insert into public.customers(id) values (p_user) on conflict do nothing; end if;
  perform set_config('app.bypass_guard', 'off', true);
  perform public._log_admin('role:set', 'profile', p_user::text, jsonb_build_object('from', v_cur, 'to', p_role));
end $$;

-- ── Abonnements / paiements / promotions (paiements enregistrés manuellement au lancement) ──
create or replace function public.provider_request_subscription(p_reference text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_prov public.providers; v_plan public.plans; v_pay uuid;
begin
  select * into v_prov from public.providers where user_id = auth.uid();
  if not found then raise exception 'Réservé aux prestataires' using errcode = '42501'; end if;
  select * into v_plan from public.plans where code = 'premium' and is_active;
  if not found then raise exception 'Offre indisponible'; end if;
  if exists (select 1 from public.payments where provider_id = v_prov.id and purpose = 'subscription' and status = 'pending') then
    raise exception 'Un paiement Premium est déjà en attente de confirmation';
  end if;
  insert into public.payments(provider_id, user_id, purpose, plan_code, amount_fcfa, provider_reference)
  values (v_prov.id, auth.uid(), 'subscription', 'premium', v_plan.price_fcfa, nullif(left(trim(p_reference), 80), '')) returning id into v_pay;
  insert into public.subscriptions(provider_id, plan_code, status, payment_id) values (v_prov.id, 'premium', 'pending', v_pay);
  perform public._notify_role(array['manager','super_admin']::user_role[], 'subscription', 'Paiement Premium à confirmer', v_prov.business_name, '/admin/abonnements');
  return v_pay;
end $$;

create or replace function public.provider_request_promotion(p_category uuid, p_service uuid, p_weeks int, p_reference text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_prov public.providers; v_plan public.plans; v_pay uuid; v_amount int;
begin
  select * into v_prov from public.providers where user_id = auth.uid();
  if not found then raise exception 'Réservé aux prestataires' using errcode = '42501'; end if;
  if v_prov.listing_status <> 'published' then raise exception 'Publiez votre profil avant de le promouvoir'; end if;
  if p_weeks is null or p_weeks < 1 or p_weeks > 26 then raise exception 'Durée invalide (1 à 26 semaines)'; end if;
  if p_service is not null and not exists (select 1 from public.services where id = p_service and provider_id = v_prov.id) then
    raise exception 'Service introuvable';
  end if;
  select * into v_plan from public.plans where code = 'promotion' and is_active;
  if not found then raise exception 'Offre indisponible'; end if;
  v_amount := v_plan.price_fcfa * p_weeks;
  insert into public.payments(provider_id, user_id, purpose, plan_code, amount_fcfa, provider_reference)
  values (v_prov.id, auth.uid(), 'promotion', 'promotion', v_amount, nullif(left(trim(p_reference), 80), '')) returning id into v_pay;
  insert into public.promotions(provider_id, service_id, category_id, weeks, price_fcfa, payment_id)
  values (v_prov.id, p_service, p_category, p_weeks, v_amount, v_pay);
  perform public._notify_role(array['manager','super_admin']::user_role[], 'subscription', 'Paiement Promotion à confirmer', v_prov.business_name, '/admin/abonnements');
  return v_pay;
end $$;

create or replace function public.admin_review_payment(p_payment uuid, p_confirm boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_pay public.payments; v_start timestamptz; v_inv text;
begin
  if not public.is_manager() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  select * into v_pay from public.payments where id = p_payment for update;
  if not found or v_pay.status <> 'pending' then raise exception 'Paiement introuvable ou déjà traité'; end if;
  if not p_confirm and char_length(coalesce(trim(p_note), '')) < 5 then raise exception 'Motif de refus requis'; end if;

  if p_confirm then
    v_inv := 'CC-' || to_char(now() at time zone 'Africa/Brazzaville', 'YYYY') || '-' || lpad(nextval('public.invoice_seq')::text, 6, '0');
    update public.payments set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now(), invoice_number = v_inv, note = nullif(trim(p_note), '') where id = p_payment;
    if v_pay.purpose = 'subscription' then
      select greatest(now(), coalesce(max(expires_at), now())) into v_start
        from public.subscriptions where provider_id = v_pay.provider_id and plan_code = 'premium' and status = 'active' and expires_at > now();
      update public.subscriptions set status = 'active', starts_at = v_start, expires_at = v_start + interval '1 month' where payment_id = p_payment;
    else
      update public.promotions set status = 'active', starts_at = now(), ends_at = now() + make_interval(weeks => weeks) where payment_id = p_payment;
    end if;
  else
    update public.payments set status = 'rejected', confirmed_by = auth.uid(), confirmed_at = now(), note = trim(p_note) where id = p_payment;
    update public.subscriptions set status = 'cancelled' where payment_id = p_payment;
    update public.promotions set status = 'rejected' where payment_id = p_payment;
  end if;
  perform public.notify(v_pay.user_id, 'subscription',
    case when p_confirm then 'Paiement confirmé' else 'Paiement non confirmé' end,
    case when p_confirm then 'Facture ' || v_inv || ' — votre offre est active.' else trim(p_note) end, '/espace-prestataire/abonnement');
  perform public._log_admin('payment:' || case when p_confirm then 'confirmed' else 'rejected' end, 'payment', p_payment::text, jsonb_build_object('amount', v_pay.amount_fcfa, 'note', p_note));
end $$;

create or replace function public.admin_update_plan(p_code text, p_name text, p_price int, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if p_price < 0 then raise exception 'Prix invalide'; end if;
  update public.plans set name = p_name, price_fcfa = p_price, is_active = p_active, updated_at = now() where code = p_code;
  perform public._log_admin('plan:update', 'plan', p_code, jsonb_build_object('name', p_name, 'price', p_price, 'active', p_active));
end $$;

-- ── Détection de comportements anormaux (règles simples, examen humain obligatoire) ──
create or replace function public.run_anomaly_detection() returns int
language plpgsql security definer set search_path = public as $$
declare v_n int := 0; v_c int;
begin
  if auth.uid() is not null and not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;

  insert into public.anomaly_flags(kind, subject_type, subject_id, details)
  select 'multiple_reports', 'provider', t.target_id, jsonb_build_object('reports_30d', t.c)
  from (select target_id, count(*) c from public.reports where target_type = 'provider' and created_at > now() - interval '30 days' group by 1 having count(*) >= 3) t
  on conflict do nothing;
  get diagnostics v_c = row_count; v_n := v_n + v_c;

  insert into public.anomaly_flags(kind, subject_type, subject_id, details)
  select 'review_burst', 'profile', t.reviewer_id, jsonb_build_object('reviews_24h', t.c)
  from (select reviewer_id, count(*) c from public.reviews where created_at > now() - interval '24 hours' group by 1 having count(*) >= 3) t
  on conflict do nothing;
  get diagnostics v_c = row_count; v_n := v_n + v_c;

  insert into public.anomaly_flags(kind, subject_type, subject_id, details)
  select 'review_spike', 'provider', t.provider_id, jsonb_build_object('reviews_24h', t.c)
  from (select provider_id, count(*) c from public.reviews where created_at > now() - interval '24 hours' group by 1 having count(*) >= 5) t
  on conflict do nothing;
  get diagnostics v_c = row_count; v_n := v_n + v_c;

  insert into public.anomaly_flags(kind, subject_type, subject_id, details)
  select 'request_flood', 'profile', t.customer_id, jsonb_build_object('requests_24h', t.c)
  from (select customer_id, count(*) c from public.service_requests where created_at > now() - interval '24 hours' group by 1 having count(*) >= 5) t
  on conflict do nothing;
  get diagnostics v_c = row_count; v_n := v_n + v_c;

  insert into public.anomaly_flags(kind, subject_type, subject_id, details)
  select 'duplicate_whatsapp', 'provider', p.id, jsonb_build_object('shared_with', d.c - 1)
  from public.providers p
  join (select whatsapp, count(*) c from public.providers where whatsapp is not null group by 1 having count(*) > 1) d on d.whatsapp = p.whatsapp
  on conflict do nothing;
  get diagnostics v_c = row_count; v_n := v_n + v_c;

  if auth.uid() is not null then perform public._log_admin('anomaly:scan', 'system', null, jsonb_build_object('new_flags', v_n)); end if;
  return v_n;
end $$;

create or replace function public.admin_resolve_anomaly(p_flag uuid, p_status text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Non autorisé' using errcode = '42501'; end if;
  if p_status not in ('dismissed','actioned') then raise exception 'Statut invalide'; end if;
  update public.anomaly_flags set status = p_status where id = p_flag;
  perform public._log_admin('anomaly:' || p_status, 'anomaly_flag', p_flag::text, jsonb_build_object('note', p_note));
end $$;

-- ── Limitation de débit & statistiques (appelées côté serveur avec la clé service) ──
create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_window timestamptz; v_hits int;
begin
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits(key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  if random() < 0.01 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return v_hits <= p_max;
end $$;

create or replace function public.record_profile_view(p_provider uuid, p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare v_ins int;
begin
  insert into public.profile_views(provider_id, visitor_key) values (p_provider, left(p_key, 64)) on conflict do nothing;
  get diagnostics v_ins = row_count;
  if v_ins > 0 then
    perform set_config('app.bypass_guard', 'on', true);
    update public.providers set view_count = view_count + 1 where id = p_provider;
    perform set_config('app.bypass_guard', 'off', true);
  end if;
end $$;

-- ── Droits d'exécution ─────────────────────────────────────────────────
-- Fonctions internes : jamais appelables depuis le navigateur.
revoke execute on function public.notify(uuid,text,text,text,text)                       from public, anon, authenticated;
revoke execute on function public._notify_role(user_role[],text,text,text,text)          from public, anon, authenticated;
revoke execute on function public._log_admin(text,text,text,jsonb)                       from public, anon, authenticated;
revoke execute on function public._set_trust(uuid,trust_level,text)                      from public, anon, authenticated;
revoke execute on function public.refresh_provider_rating(uuid)                          from public, anon, authenticated;
revoke execute on function public.rate_limit_hit(text,int,int)                           from public, anon, authenticated;
revoke execute on function public.record_profile_view(uuid,text)                         from public, anon, authenticated;
revoke execute on function public.handle_new_user()                                      from public, anon, authenticated;
revoke execute on function public.sync_auth_phone()                                      from public, anon, authenticated;
-- RPC métier : utilisateurs connectés uniquement (le contrôle fin est dans la fonction).
do $$
declare f text;
begin
  foreach f in array array[
    'accept_proposal(uuid)','complete_request(uuid)','cancel_request(uuid)','refresh_my_status()','submit_appeal(uuid,text)',
    'admin_set_user_status(uuid,text,text,uuid,int)','admin_decide_appeal(uuid,boolean,text)',
    'admin_update_report(uuid,report_status,text,text)','admin_moderate_content(text,uuid,boolean,text)',
    'admin_set_trust_level(uuid,trust_level,text)','admin_review_verification(uuid,text,text)',
    'admin_log_document_access(uuid)','admin_set_role(uuid,user_role)',
    'provider_request_subscription(text)','provider_request_promotion(uuid,uuid,int,text)',
    'admin_review_payment(uuid,boolean,text)','admin_update_plan(text,text,int,boolean)',
    'run_anomaly_detection()','admin_resolve_anomaly(uuid,text,text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant  execute on function public.%s to authenticated', f);
  end loop;
end $$;
