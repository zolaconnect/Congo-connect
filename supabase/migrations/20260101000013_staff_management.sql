-- CONGO CONNECT — Migration 13 : gestion de l'équipe (modérateurs / gestionnaires / administrateurs) par le super administrateur.
-- Non destructive : ajoute deux fonctions. Aucun secret requis : la personne crée d'abord un compte, le super administrateur le promeut par e-mail.

create or replace function public.admin_list_staff()
returns table(id uuid, full_name text, email text, role user_role, status text, mfa_enabled boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_super() then raise exception 'Réservé au super administrateur' using errcode = '42501'; end if;
  return query
    select p.id, p.full_name, u.email::text, p.role, p.status::text,
           exists (select 1 from auth.mfa_factors f where f.user_id = p.id and f.status = 'verified'),
           p.created_at
      from public.profiles p join auth.users u on u.id = p.id
     where p.role in ('moderator','manager','super_admin')
     order by case p.role when 'super_admin' then 0 when 'manager' then 1 else 2 end, p.created_at;
end $$;

create or replace function public.admin_set_role_by_email(p_email text, p_role user_role) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_user uuid; v_cur user_role;
begin
  if not public.is_super() then raise exception 'Réservé au super administrateur' using errcode = '42501'; end if;
  if p_role = 'provider' then raise exception 'Rôle invalide'; end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_user is null then raise exception 'Aucun compte avec cet e-mail : la personne doit d''abord créer un compte client'; end if;
  if v_user = auth.uid() then raise exception 'Vous ne pouvez pas modifier votre propre rôle'; end if;
  select role into v_cur from public.profiles where id = v_user;
  if v_cur is null then raise exception 'Compte introuvable'; end if;
  if v_cur = 'provider' then raise exception 'Ce compte est un compte prestataire : utilisez un autre e-mail'; end if;
  if v_cur = p_role then return; end if;
  perform set_config('app.bypass_guard', 'on', true);
  update public.profiles set role = p_role where id = v_user;
  if p_role = 'customer' then insert into public.customers(id) values (v_user) on conflict do nothing; end if;
  perform set_config('app.bypass_guard', 'off', true);
  perform public._log_admin('role:set', 'profile', v_user::text, jsonb_build_object('from', v_cur, 'to', p_role, 'by_email', true));
end $$;

revoke execute on function public.admin_list_staff() from public, anon;
revoke execute on function public.admin_set_role_by_email(text, user_role) from public, anon;
grant execute on function public.admin_list_staff() to authenticated;
grant execute on function public.admin_set_role_by_email(text, user_role) to authenticated;
