-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 7 : double authentification (TOTP) obligatoire pour le personnel
-- Un compte moderator / manager / super_admin dont la session n'est pas au niveau 'aal2' perd TOUS ses
-- privilèges côté base : auth_role() renvoie NULL, donc is_staff()/is_moderator()/is_manager()/is_super() = faux,
-- et les RPC d'administration, les politiques RLS et l'accès aux justificatifs lui sont refusés.
-- Non destructive : redéfinit seulement auth_role() (create or replace).
-- ════════════════════════════════════════════════════════════════════════
create or replace function public.mfa_ok() returns boolean
language sql stable as $$ select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' $$;

create or replace function public.auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select case when p.role in ('moderator','manager','super_admin') and not public.mfa_ok() then null else p.role end
    from public.profiles p where p.id = auth.uid() and p.status = 'active'
$$;
