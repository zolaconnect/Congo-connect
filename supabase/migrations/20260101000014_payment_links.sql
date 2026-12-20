-- CONGO CONNECT — Migration 14 : paiement par lien externe + capture d'écran de preuve (Premium et Promotion).
-- La fonctionnalité reste bloquée tant que (1) les offres ne sont pas activées et (2) le lien de paiement correspondant n'est pas renseigné par le super administrateur.
-- Non destructive : colonne ajoutée, clés de réglage par défaut, nouvelles surcharges de fonctions. Les anciennes versions sont neutralisées (même signature) pour empêcher tout contournement.

alter table public.payments add column if not exists proof_path text;

insert into public.site_settings (key, value) values ('payment_link_premium', '""'), ('payment_link_promotion', '""')
on conflict (key) do nothing;

-- Les gestionnaires peuvent voir et supprimer les captures de paiement (dossier <user>/payment-proofs/)
drop policy if exists "paymentproof_manager_select" on storage.objects;
create policy "paymentproof_manager_select" on storage.objects for select to authenticated
  using (bucket_id = 'private-documents' and (storage.foldername(name))[2] = 'payment-proofs' and public.is_manager());
drop policy if exists "paymentproof_manager_delete" on storage.objects;
create policy "paymentproof_manager_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private-documents' and (storage.foldername(name))[2] = 'payment-proofs' and public.is_manager());

create or replace function public._payment_link_set(p_key text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select char_length(trim(both '"' from value::text)) > 0 from public.site_settings where key = p_key), false)
$$;
revoke execute on function public._payment_link_set(text) from public, anon, authenticated;

create or replace function public._check_proof(p_proof text) returns void
language plpgsql security definer set search_path = public, storage, pg_temp as $$
begin
  if p_proof is null or p_proof !~ ('^' || auth.uid()::text || '/payment-proofs/[^/]+$') then
    raise exception 'Joignez la capture d''écran de votre paiement';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'private-documents' and name = p_proof) then
    raise exception 'La capture d''écran n''a pas été reçue : réessayez';
  end if;
end $$;
revoke execute on function public._check_proof(text) from public, anon, authenticated;

-- Anciennes signatures : neutralisées
create or replace function public.provider_request_subscription(p_reference text) returns uuid
language plpgsql security definer set search_path = public as $$
begin raise exception 'Joignez la capture d''écran de votre paiement'; end $$;
create or replace function public.provider_request_promotion(p_category uuid, p_service uuid, p_weeks int, p_reference text) returns uuid
language plpgsql security definer set search_path = public as $$
begin raise exception 'Joignez la capture d''écran de votre paiement'; end $$;

create or replace function public.provider_request_subscription(p_reference text, p_proof text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_prov public.providers; v_plan public.plans; v_pay uuid;
begin
  select * into v_prov from public.providers where user_id = auth.uid();
  if not found then raise exception 'Réservé aux prestataires' using errcode = '42501'; end if;
  if not public._payment_link_set('payment_link_premium') then raise exception 'Le paiement en ligne n''est pas encore disponible'; end if;
  perform public._check_proof(p_proof);
  select * into v_plan from public.plans where code = 'premium' and is_active;
  if not found then raise exception 'Offre indisponible'; end if;
  if exists (select 1 from public.payments where provider_id = v_prov.id and purpose = 'subscription' and status = 'pending') then
    raise exception 'Un paiement Premium est déjà en attente de confirmation';
  end if;
  insert into public.payments(provider_id, user_id, purpose, plan_code, amount_fcfa, provider_reference, method, proof_path)
  values (v_prov.id, auth.uid(), 'subscription', 'premium', v_plan.price_fcfa, nullif(left(trim(p_reference), 80), ''), 'autre', p_proof) returning id into v_pay;
  insert into public.subscriptions(provider_id, plan_code, status, payment_id) values (v_prov.id, 'premium', 'pending', v_pay);
  perform public._notify_role(array['manager','super_admin']::user_role[], 'subscription', 'Paiement Premium à confirmer', v_prov.business_name, '/admin/abonnements');
  return v_pay;
end $$;

create or replace function public.provider_request_promotion(p_category uuid, p_service uuid, p_weeks int, p_reference text, p_proof text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_prov public.providers; v_plan public.plans; v_pay uuid; v_amount int;
begin
  select * into v_prov from public.providers where user_id = auth.uid();
  if not found then raise exception 'Réservé aux prestataires' using errcode = '42501'; end if;
  if not public._payment_link_set('payment_link_promotion') then raise exception 'Le paiement en ligne n''est pas encore disponible'; end if;
  perform public._check_proof(p_proof);
  if v_prov.listing_status <> 'published' then raise exception 'Publiez votre profil avant de le promouvoir'; end if;
  if p_weeks is null or p_weeks < 1 or p_weeks > 26 then raise exception 'Durée invalide (1 à 26 semaines)'; end if;
  if p_service is not null and not exists (select 1 from public.services where id = p_service and provider_id = v_prov.id) then
    raise exception 'Service introuvable';
  end if;
  select * into v_plan from public.plans where code = 'promotion' and is_active;
  if not found then raise exception 'Offre indisponible'; end if;
  v_amount := v_plan.price_fcfa * p_weeks;
  insert into public.payments(provider_id, user_id, purpose, plan_code, amount_fcfa, provider_reference, method, proof_path)
  values (v_prov.id, auth.uid(), 'promotion', 'promotion', v_amount, nullif(left(trim(p_reference), 80), ''), 'autre', p_proof) returning id into v_pay;
  insert into public.promotions(provider_id, service_id, category_id, weeks, price_fcfa, payment_id)
  values (v_prov.id, p_service, p_category, p_weeks, v_amount, v_pay);
  perform public._notify_role(array['manager','super_admin']::user_role[], 'subscription', 'Paiement Promotion à confirmer', v_prov.business_name, '/admin/abonnements');
  return v_pay;
end $$;

revoke execute on function public.provider_request_subscription(text, text) from public, anon;
revoke execute on function public.provider_request_promotion(uuid, uuid, int, text, text) from public, anon;
grant execute on function public.provider_request_subscription(text, text) to authenticated;
grant execute on function public.provider_request_promotion(uuid, uuid, int, text, text) to authenticated;
