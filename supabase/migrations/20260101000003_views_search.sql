-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 3/5 : vues publiques sûres + moteur de recherche
-- Les tables sensibles (providers, profiles, reviews…) ne sont PAS lisibles par le public.
-- Le public lit uniquement ces vues, qui n'exposent aucune donnée privée
-- (ni téléphone, ni WhatsApp, ni e-mail, ni nom complet, ni pièce d'identité).
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.short_name(p_full text) returns text
language sql immutable as $$
  select case
    when array_length(regexp_split_to_array(trim(coalesce(p_full,'')), '\s+'), 1) >= 2
      then (regexp_split_to_array(trim(p_full), '\s+'))[1] || ' ' ||
           upper(left((regexp_split_to_array(trim(p_full), '\s+'))[array_length(regexp_split_to_array(trim(p_full), '\s+'), 1)], 1)) || '.'
    when trim(coalesce(p_full,'')) <> '' then trim(p_full)
    else 'Client' end
$$;

create or replace function public.like_pattern(t text) returns text
language sql stable set search_path = public, extensions as $$
  select '%' || replace(replace(replace(lower(unaccent(trim(t))), '\', '\\'), '%', '\%'), '_', '\_') || '%'
$$;

-- Un prestataire est « public » s'il est publié et si son compte est actif.
create or replace function public.provider_is_public(p_provider uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.providers p join public.profiles pr on pr.id = p.user_id
                 where p.id = p_provider and p.listing_status = 'published' and pr.status = 'active')
$$;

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
  p.is_demo, p.created_at
from public.providers p
join public.profiles pr on pr.id = p.user_id and pr.status = 'active'
left join public.categories c on c.id = p.category_id
left join public.zones z on z.id = p.zone_id
where p.listing_status = 'published';

create or replace view public.reviews_public with (security_invoker = false) as
select r.id, r.provider_id, r.rating, r.comment, r.created_at, public.short_name(pr.full_name) as reviewer_display
from public.reviews r
join public.profiles pr on pr.id = r.reviewer_id
where r.status = 'published' and public.provider_is_public(r.provider_id);

create or replace view public.category_stats with (security_invoker = false) as
select c.id, c.slug,
       (select count(*) from public.provider_public pp
         where pp.category_id = c.id or pp.category_id in (select id from public.categories where parent_id = c.id)) as provider_count
from public.categories c;

create or replace view public.testimonials_public with (security_invoker = false) as
select id, display_name, body, created_at from public.testimonials where status = 'approved';

grant select on public.provider_public, public.reviews_public, public.category_stats, public.testimonials_public to anon, authenticated;

-- ── Moteur de recherche ────────────────────────────────────────────────
-- Classement TRANSPARENT (publié sur /comment-ca-marche) :
--   note×10 + min(avis,20) + confiance (recommandé 15 / vérifié 8) + Premium 5 + promotion 10 + disponible 2
-- Un paiement ne donne JAMAIS le statut vérifié : il n'influence que les points Premium/promotion, étiquetés « Sponsorisé ».
create or replace function public.search_providers(
  p_q             text default null,
  p_category      uuid default null,
  p_zone          int  default null,
  p_quartier      text default null,
  p_budget        int  default null,
  p_availability  availability_status default null,
  p_verified_only boolean default false,
  p_min_rating    numeric default 0,
  p_sort          text default 'recommended',
  p_limit         int default 24,
  p_offset        int default 0
) returns table (
  id uuid, slug text, business_name text, headline text,
  category_id uuid, category_slug text, category_name text, category_image text,
  zone_name text, city text, quartier text,
  price_from int, price_to int, price_unit text,
  availability availability_status, trust_level trust_level,
  rating_avg numeric, rating_count int, documented_count int,
  cover_path text, avatar_url text, phone_verified boolean, is_premium boolean, is_promoted boolean, is_demo boolean,
  created_at timestamptz, rank_score numeric, total_count bigint
)
language sql stable set search_path = public, extensions as $$
  with words as (
    select coalesce(array_agg(w), '{}') as ws
    from unnest(string_to_array(regexp_replace(coalesce(trim(p_q), ''), '\s+', ' ', 'g'), ' ')) w
    where w <> '' and char_length(w) >= 2
  ),
  cats as (
    select c.id from public.categories c where p_category is not null and (c.id = p_category or c.parent_id = p_category)
  ),
  base as (
    select pp.*,
      lower(unaccent(coalesce(pp.business_name,'') || ' ' || coalesce(pp.headline,'') || ' ' || coalesce(pp.bio,'') || ' ' ||
                     array_to_string(pp.skills, ' ') || ' ' || coalesce(pp.category_name,'') || ' ' || coalesce(pp.quartier,'') || ' ' || coalesce(pp.zone_name,''))) as doc,
      (coalesce(pp.rating_avg, 0) * 10 + least(pp.rating_count, 20)
        + case pp.trust_level when 'recommended' then 15 when 'verified' then 8 else 0 end
        + case when pp.is_premium  then 5  else 0 end
        + case when pp.is_promoted then 10 else 0 end
        + case pp.availability when 'available' then 2 else 0 end)::numeric as rank_score
    from public.provider_public pp
    where (p_category is null or pp.category_id in (select id from cats))
      and (p_zone is null or pp.zone_id = p_zone or p_zone = any(pp.intervention_zone_ids))
      and (nullif(trim(p_quartier), '') is null or lower(unaccent(coalesce(pp.quartier, ''))) like public.like_pattern(p_quartier))
      and (p_budget is null or pp.price_from is null or pp.price_from <= p_budget)
      and (p_availability is null or pp.availability = p_availability)
      and (not p_verified_only or pp.trust_level in ('verified','recommended'))
      and (coalesce(p_min_rating, 0) <= 0 or (pp.rating_count > 0 and pp.rating_avg >= p_min_rating))
  ),
  filtered as (
    select b.* from base b, words w
    where cardinality(w.ws) = 0
       or not exists (
            select 1 from unnest(w.ws) word
            where not (b.doc like public.like_pattern(word)
                       or exists (select 1 from public.services s
                                  where s.provider_id = b.id and s.is_active and s.moderation = 'visible'
                                    and lower(unaccent(s.title)) like public.like_pattern(word))))
  )
  select f.id, f.slug, f.business_name, f.headline, f.category_id, f.category_slug, f.category_name, f.category_image,
         f.zone_name, f.city, f.quartier, f.price_from, f.price_to, f.price_unit, f.availability, f.trust_level,
         f.rating_avg, f.rating_count, f.documented_count, f.cover_path, f.avatar_url, f.phone_verified, f.is_premium, f.is_promoted, f.is_demo,
         f.created_at, f.rank_score, count(*) over () as total_count
  from filtered f
  order by
    case when p_sort = 'rating'    then f.rating_avg end desc nulls last,
    case when p_sort = 'rating'    then f.rating_count end desc nulls last,
    case when p_sort = 'recent'    then extract(epoch from f.created_at) end desc nulls last,
    case when p_sort = 'price_asc' then coalesce(f.price_from, 2147483647) end asc nulls last,
    case when p_sort not in ('rating','recent','price_asc') then f.rank_score end desc nulls last,
    f.created_at desc
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0)
$$;

grant execute on function public.search_providers(text,uuid,int,text,int,availability_status,boolean,numeric,text,int,int) to anon, authenticated;
