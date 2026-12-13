-- CONGO CONNECT — Migration 10 : durcissement (conseillers Supabase). Non destructive.
-- 1) search_path figé sur les fonctions signalées ; 2) fonctions de déclencheur non appelables par les clients ;
-- 3) index sur les clés étrangères non couvertes. (Réécriture des politiques RLS : migration séparée, à tester.)

do $$
declare r record;
begin
  -- 1) search_path fixe (évite le détournement par un schéma contrôlé par l'appelant)
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('set_updated_at','slugify','_guard_off','guard_profile_update','guard_provider_write',
                 'guard_request_write','guard_proposal_write','guard_review_insert','guard_portfolio_limit','short_name','mfa_ok')
  loop execute format('alter function %s set search_path = public, pg_temp', r.sig); end loop;

  -- 2) les fonctions de déclencheur n'ont pas à être exécutables via l'API
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'trg\_%' or p.proname in ('audit_trigger','rls_auto_enable','handle_new_user','sync_auth_phone'))
  loop execute format('revoke execute on function %s from public, anon, authenticated', r.sig); end loop;
end $$;

-- 3) index de clés étrangères
create index if not exists admin_logs_actor_idx on public.admin_logs(actor_id);
create index if not exists customers_zone_idx on public.customers(zone_id);
create index if not exists email_outbox_user_idx on public.email_outbox(user_id);
create index if not exists favorites_provider_idx on public.favorites(provider_id);
create index if not exists payments_confirmed_by_idx on public.payments(confirmed_by);
create index if not exists payments_plan_code_idx on public.payments(plan_code);
create index if not exists payments_user_idx on public.payments(user_id);
create index if not exists promotions_payment_idx on public.promotions(payment_id);
create index if not exists promotions_provider_fk_idx on public.promotions(provider_id);
create index if not exists promotions_service_idx on public.promotions(service_id);
create index if not exists report_events_actor_idx on public.report_events(actor_id);
create index if not exists report_events_report_idx on public.report_events(report_id);
create index if not exists reports_assigned_to_idx on public.reports(assigned_to);
create index if not exists reports_reporter_idx on public.reports(reporter_id);
create index if not exists reports_target_user_idx on public.reports(target_user_id);
create index if not exists reviews_reviewer_idx on public.reviews(reviewer_id);
create index if not exists sanctions_issued_by_idx on public.sanctions(issued_by);
create index if not exists sanctions_lifted_by_idx on public.sanctions(lifted_by);
create index if not exists sanctions_report_idx on public.sanctions(report_id);
create index if not exists requests_accepted_proposal_idx on public.service_requests(accepted_proposal_id);
create index if not exists requests_zone_idx on public.service_requests(zone_id);
create index if not exists site_settings_updated_by_idx on public.site_settings(updated_by);
create index if not exists subscriptions_payment_idx on public.subscriptions(payment_id);
create index if not exists subscriptions_plan_idx on public.subscriptions(plan_code);
create index if not exists verif_docs_user_idx on public.verification_documents(user_id);
create index if not exists verif_history_actor_idx on public.verification_history(actor_id);
create index if not exists verif_history_request_idx on public.verification_history(verification_request_id);
create index if not exists verif_requests_reviewer_idx on public.verification_requests(reviewer_id);
create index if not exists verif_requests_user_idx on public.verification_requests(user_id);
create index if not exists zones_parent_idx on public.zones(parent_id);
