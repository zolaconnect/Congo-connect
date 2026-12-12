-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 6 : interrupteur « offres et abonnements » (désactivé par défaut)
-- Non destructive : n'ajoute qu'un réglage et un garde-fou. Aucune table existante n'est modifiée.
-- Activation ensuite depuis l'administration (Paramètres ou Abonnements & pubs), super administrateur uniquement.
-- ════════════════════════════════════════════════════════════════════════
insert into public.site_settings (key, value) values ('subscriptions_enabled', 'false') on conflict (key) do nothing;

create or replace function public.subscriptions_enabled() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.site_settings where key = 'subscriptions_enabled'), false)
$$;
grant execute on function public.subscriptions_enabled() to anon, authenticated;

-- Garde-fou côté base : tant que l'interrupteur est coupé, aucun paiement ni aucune promotion ne peut être créé
-- (l'interface masquée ne suffit pas : l'appel direct à l'API est refusé aussi).
create or replace function public.guard_billing_enabled() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.subscriptions_enabled() then
    raise exception 'Les offres et abonnements ne sont pas activés.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.guard_billing_enabled() from public, anon, authenticated;
drop trigger if exists payments_billing_guard on public.payments;
create trigger payments_billing_guard before insert on public.payments for each row execute function public.guard_billing_enabled();
drop trigger if exists promotions_billing_guard on public.promotions;
create trigger promotions_billing_guard before insert on public.promotions for each row execute function public.guard_billing_enabled();
drop trigger if exists subscriptions_billing_guard on public.subscriptions;
create trigger subscriptions_billing_guard before insert on public.subscriptions for each row execute function public.guard_billing_enabled();
