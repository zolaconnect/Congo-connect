-- CONGO CONNECT — Migration 11 : fonctionnalités activables depuis l'administration + textes éditables.
-- Non destructive. Une clé absente = comportement par défaut (activé), sauf subscriptions_enabled (désactivé).

insert into public.site_settings (key, value) values
  ('feature_client_signup', 'true'), ('feature_provider_signup', 'true'), ('feature_google_login', 'true'),
  ('feature_requests', 'true'), ('feature_reviews', 'true'), ('feature_favorites', 'true'), ('feature_portfolio', 'true'),
  ('feature_home_categories', 'true'), ('feature_home_faq', 'true'), ('feature_theme_toggle', 'false'),
  ('maintenance_mode', 'false'),
  ('hero_title', '""'), ('hero_subtitle', '""'), ('announcement', '""'), ('maintenance_message', '""')
on conflict (key) do nothing;

create or replace function public.feature_enabled(p_key text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select value <> 'false'::jsonb from public.site_settings where key = p_key), true)
$$;
revoke execute on function public.feature_enabled(text) from public, anon, authenticated;

-- Garde-fou côté base : l'interrupteur coupé bloque aussi l'appel direct à l'API (pas seulement l'interface).
create or replace function public.guard_feature() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.feature_enabled(tg_argv[0]) then raise exception '%', tg_argv[1] using errcode = 'P0001'; end if;
  return new;
end $$;
revoke execute on function public.guard_feature() from public, anon, authenticated;

drop trigger if exists feature_guard on public.service_requests;
create trigger feature_guard before insert on public.service_requests for each row execute function public.guard_feature('feature_requests', 'Les demandes de service sont momentanément désactivées.');
drop trigger if exists feature_guard on public.reviews;
create trigger feature_guard before insert on public.reviews for each row execute function public.guard_feature('feature_reviews', 'Les avis sont momentanément désactivés.');
drop trigger if exists feature_guard on public.favorites;
create trigger feature_guard before insert on public.favorites for each row execute function public.guard_feature('feature_favorites', 'Les favoris sont momentanément désactivés.');
drop trigger if exists feature_guard on public.portfolio_items;
create trigger feature_guard before insert on public.portfolio_items for each row execute function public.guard_feature('feature_portfolio', 'La galerie est momentanément désactivée.');
drop trigger if exists feature_guard on public.proposals;
create trigger feature_guard before insert on public.proposals for each row execute function public.guard_feature('feature_requests', 'Les demandes de service sont momentanément désactivées.');
