-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 4/5 : Row Level Security (activée sur TOUTES les tables)
-- Règle : tout est refusé par défaut ; seules les politiques ci-dessous ouvrent l'accès.
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.my_provider_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.providers where user_id = auth.uid()
$$;

create or replace function public.has_completed_service() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.service_requests where customer_id = auth.uid() and status = 'completed')
      or exists (select 1 from public.providers where user_id = auth.uid() and documented_count > 0)
$$;

create or replace function public.resubmit_verification(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.verification_requests set status = 'pending'
   where id = p_request and user_id = auth.uid() and status = 'needs_info';
  if not found then raise exception 'Demande introuvable'; end if;
  insert into public.verification_history(verification_request_id, actor_id, action, note) values (p_request, auth.uid(), 'resubmitted', null);
  perform public._notify_role(array['moderator','super_admin']::user_role[], 'verification', 'Vérification complétée', 'Un prestataire a répondu à votre demande.', '/admin/verifications/' || p_request);
end $$;
revoke execute on function public.resubmit_verification(uuid) from public, anon;
grant  execute on function public.resubmit_verification(uuid) to authenticated;

-- ── Activation RLS ─────────────────────────────────────────────────────
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Surface d'attaque minimale pour les visiteurs anonymes : lecture seule des contenus publics.
revoke all on all tables in schema public from anon;
grant select on public.zones, public.categories, public.faqs, public.plans, public.site_settings,
                public.services, public.portfolio_items,
                public.provider_public, public.reviews_public, public.category_stats, public.testimonials_public to anon;

-- ── Référentiels ───────────────────────────────────────────────────────
create policy zones_read   on public.zones      for select using (is_active or public.is_staff());
create policy zones_write  on public.zones      for all    using (public.is_manager()) with check (public.is_manager());
create policy cat_read     on public.categories for select using (is_active or public.is_staff());
create policy cat_write    on public.categories for all    using (public.is_manager()) with check (public.is_manager());
create policy plans_read   on public.plans      for select using (true);
create policy faqs_read    on public.faqs       for select using (is_published or public.is_manager());
create policy faqs_write   on public.faqs       for all    using (public.is_manager()) with check (public.is_manager());
create policy settings_read  on public.site_settings for select using (true);   -- aucune donnée secrète dans ce tableau
create policy settings_write on public.site_settings for all using (public.is_super()) with check (public.is_super());

-- ── Profils & comptes ──────────────────────────────────────────────────
create policy profiles_read   on public.profiles  for select using (id = auth.uid() or public.is_staff());
create policy profiles_update on public.profiles  for update using (id = auth.uid()) with check (id = auth.uid());
create policy customers_read  on public.customers for select using (id = auth.uid() or public.is_staff());
create policy customers_write on public.customers for all    using (id = auth.uid()) with check (id = auth.uid());

create policy providers_read   on public.providers for select using (user_id = auth.uid() or public.is_staff());
create policy providers_update on public.providers for update using (user_id = auth.uid() and public.auth_role() = 'provider')
                                                           with check (user_id = auth.uid());

-- ── Services & galerie ─────────────────────────────────────────────────
create policy services_read on public.services for select using (
  provider_id = public.my_provider_id() or public.is_staff()
  or (is_active and moderation = 'visible' and public.provider_is_public(provider_id)));
create policy services_write on public.services for all
  using      (provider_id = public.my_provider_id() and public.auth_role() = 'provider')
  with check (provider_id = public.my_provider_id() and public.auth_role() = 'provider');

create policy portfolio_read on public.portfolio_items for select using (
  provider_id = public.my_provider_id() or public.is_staff() or public.provider_is_public(provider_id));
create policy portfolio_write on public.portfolio_items for all
  using      (provider_id = public.my_provider_id() and public.auth_role() = 'provider')
  with check (provider_id = public.my_provider_id() and public.auth_role() = 'provider'
              and image_path like auth.uid()::text || '/%');

-- ── Demandes & propositions ────────────────────────────────────────────
create policy requests_read on public.service_requests for select using (
  customer_id = auth.uid() or public.is_staff() or public.can_provider_see_request(id));
create policy requests_insert on public.service_requests for insert with check (
  customer_id = auth.uid() and public.auth_role() = 'customer'
  and (target_provider_id is null or public.provider_is_public(target_provider_id))
  and not exists (select 1 from unnest(photos) p where p not like auth.uid()::text || '/%'));
create policy requests_update on public.service_requests for update
  using (customer_id = auth.uid() and public.auth_role() = 'customer') with check (customer_id = auth.uid());

create policy proposals_read on public.proposals for select using (
  provider_id = public.my_provider_id() or public.is_staff()
  or exists (select 1 from public.service_requests r where r.id = request_id and r.customer_id = auth.uid()));
create policy proposals_insert on public.proposals for insert with check (
  provider_id = public.my_provider_id() and public.auth_role() = 'provider'
  and public.can_provider_see_request(request_id)
  and exists (select 1 from public.service_requests r where r.id = request_id and r.status = 'open'));
create policy proposals_update on public.proposals for update
  using (provider_id = public.my_provider_id() and public.auth_role() = 'provider') with check (provider_id = public.my_provider_id());

-- ── Favoris, contacts, statistiques ────────────────────────────────────
create policy favorites_read   on public.favorites for select using (customer_id = auth.uid());
create policy favorites_insert on public.favorites for insert with check (customer_id = auth.uid() and public.auth_role() = 'customer' and public.provider_is_public(provider_id));
create policy favorites_delete on public.favorites for delete using (customer_id = auth.uid());

create policy contacts_read   on public.contact_events for select using (customer_id = auth.uid() or provider_id = public.my_provider_id() or public.is_staff());
create policy contacts_insert on public.contact_events for insert with check (customer_id = auth.uid() and public.auth_role() = 'customer' and public.provider_is_public(provider_id));

create policy views_read on public.profile_views for select using (provider_id = public.my_provider_id() or public.is_staff());

-- ── Avis (preuve de prestation obligatoire, pas d'auto-évaluation) ──────
create policy reviews_read on public.reviews for select using (
  reviewer_id = auth.uid() or (provider_id = public.my_provider_id() and status = 'published') or public.is_staff());
create policy reviews_insert on public.reviews for insert with check (
  reviewer_id = auth.uid() and public.can_review(request_id, provider_id));

-- ── Vérification d'identité ────────────────────────────────────────────
create policy verif_read   on public.verification_requests for select using (user_id = auth.uid() or public.is_moderator());
create policy verif_insert on public.verification_requests for insert with check (
  user_id = auth.uid() and provider_id = public.my_provider_id() and public.auth_role() = 'provider');
create policy vdocs_read   on public.verification_documents for select using (user_id = auth.uid() or public.is_moderator());
create policy vdocs_insert on public.verification_documents for insert with check (
  user_id = auth.uid() and storage_path like auth.uid()::text || '/%'
  and exists (select 1 from public.verification_requests v where v.id = verification_request_id and v.user_id = auth.uid() and v.status in ('pending','needs_info')));
create policy vdocs_delete on public.verification_documents for delete using (
  user_id = auth.uid()
  and exists (select 1 from public.verification_requests v where v.id = verification_request_id and v.status in ('pending','needs_info')));
create policy vhist_read on public.verification_history for select using (
  public.is_moderator() or exists (select 1 from public.verification_requests v where v.id = verification_request_id and v.user_id = auth.uid()));

-- ── Signalements & sanctions ───────────────────────────────────────────
create policy reports_read   on public.reports for select using (reporter_id = auth.uid() or public.is_moderator());
create policy reports_insert on public.reports for insert with check (
  reporter_id = auth.uid() and public.auth_role() in ('customer','provider')
  and not exists (select 1 from unnest(evidence_paths) p where p not like auth.uid()::text || '/%'));
create policy report_events_read on public.report_events for select using (public.is_moderator());
create policy sanctions_read on public.sanctions for select using (user_id = auth.uid() or public.is_staff());
create policy anomalies_read on public.anomaly_flags for select using (public.is_moderator());

-- ── Abonnements, paiements ─────────────────────────────────────────────
create policy payments_read on public.payments      for select using (user_id = auth.uid() or public.is_manager());
create policy subs_read     on public.subscriptions for select using (provider_id = public.my_provider_id() or public.is_manager());
create policy promos_read   on public.promotions    for select using (provider_id = public.my_provider_id() or public.is_manager());

-- ── Notifications ──────────────────────────────────────────────────────
create policy notif_read   on public.notifications for select using (user_id = auth.uid());
create policy notif_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_delete on public.notifications for delete using (user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant  update (read_at) on public.notifications to authenticated;   -- seul « lu / non lu » est modifiable

-- ── Audit, contenus ────────────────────────────────────────────────────
create policy logs_read on public.admin_logs for select using (public.is_staff());
create policy testi_read   on public.testimonials for select using (author_id = auth.uid() or public.is_staff());
create policy testi_insert on public.testimonials for insert with check (author_id = auth.uid() and status = 'pending' and public.has_completed_service());
create policy testi_update on public.testimonials for update using (public.is_moderator()) with check (public.is_moderator());
create policy testi_delete on public.testimonials for delete using (author_id = auth.uid() or public.is_moderator());

-- email_outbox et rate_limits : RLS active SANS politique = inaccessibles depuis le navigateur (service_role uniquement).
