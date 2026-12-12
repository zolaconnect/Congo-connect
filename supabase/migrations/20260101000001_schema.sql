-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 1/5 : schéma (types, tables, index, triggers)
-- Exécution : Supabase CLI (`supabase db push`) ou SQL Editor, dans l'ordre 1 → 5.
-- ════════════════════════════════════════════════════════════════════════

create schema if not exists extensions;
create extension if not exists pgcrypto  with schema extensions;
create extension if not exists pg_trgm   with schema extensions;
create extension if not exists unaccent  with schema extensions;

-- ── Types ──────────────────────────────────────────────────────────────
create type user_role           as enum ('customer','provider','moderator','manager','super_admin');
create type account_status      as enum ('active','suspended','banned');
create type trust_level         as enum ('registered','verified','recommended');   -- A / B / C
create type availability_status as enum ('available','busy','unavailable');
create type listing_status      as enum ('draft','published','hidden');
create type request_status      as enum ('open','in_progress','completed','cancelled');
create type proposal_status     as enum ('pending','accepted','rejected','withdrawn');
create type review_status       as enum ('published','hidden');
create type verification_status as enum ('pending','needs_info','approved','rejected');
create type report_reason       as enum ('fake_profile','impersonation','scam_attempt','fraudulent_payment',
                                         'harassment','non_compliant_work','dangerous_behavior',
                                         'abusive_review','inappropriate_content','other');
create type report_target       as enum ('provider','user','review','request','service');
create type report_status       as enum ('open','in_review','resolved','dismissed');
create type payment_status      as enum ('pending','confirmed','rejected');

-- ── Utilitaires ────────────────────────────────────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create or replace function public.slugify(txt text) returns text
language sql immutable as $$
  select trim(both '-' from regexp_replace(lower(translate(coalesce(txt,''),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ',
    'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY')), '[^a-z0-9]+', '-', 'g'))
$$;

-- ── Zones géographiques (arrondissements ; quartiers = texte libre ou ajout admin) ──
create table public.zones (
  id         serial primary key,
  city       text not null,
  name       text not null,
  slug       text not null unique,
  kind       text not null default 'arrondissement' check (kind in ('arrondissement','quartier')),
  parent_id  int references public.zones(id) on delete set null,
  lat        numeric(8,5),            -- centroïde (facultatif) — pour la recherche OSM évolutive
  lng        numeric(8,5),
  is_active  boolean not null default true
);
create index zones_city_idx on public.zones(city);

-- ── Catégories (10 catégories racines + 12 métiers illustrés = enfants) ─────────────
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  description text not null default '',
  icon        text not null default 'briefcase',      -- nom d'icône lucide
  image       text,                                   -- fichier dans /public/images/congo-connect/
  parent_id   uuid references public.categories(id) on delete cascade,
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index categories_parent_idx on public.categories(parent_id);

-- ── Profils (1-1 avec auth.users) ──────────────────────────────────────
create table public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  role                user_role      not null default 'customer',
  status              account_status not null default 'active',
  full_name           text not null default '' check (char_length(full_name) <= 120),
  phone               text check (phone is null or phone ~ '^\+?[0-9 ]{8,16}$'),
  phone_verified_at   timestamptz,
  avatar_url          text,
  city                text not null default 'Brazzaville',
  locale              text not null default 'fr' check (locale in ('fr','en')),
  email_notifications boolean not null default true,
  is_demo             boolean not null default false,   -- données de démonstration (jamais en production)
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create table public.customers (
  id         uuid primary key references public.profiles(id) on delete cascade,
  zone_id    int references public.zones(id) on delete set null,
  quartier   text check (quartier is null or char_length(quartier) <= 80),
  created_at timestamptz not null default now()
);

-- ── Prestataires ───────────────────────────────────────────────────────
create table public.providers (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null unique references public.profiles(id) on delete cascade,
  slug                  text not null unique,
  business_name         text not null check (char_length(business_name) between 2 and 100),
  headline              text not null default '' check (char_length(headline) <= 140),
  bio                   text not null default '' check (char_length(bio) <= 3000),
  category_id           uuid references public.categories(id) on delete set null,
  skills                text[] not null default '{}' check (cardinality(skills) <= 20),
  zone_id               int references public.zones(id) on delete set null,
  quartier              text check (quartier is null or char_length(quartier) <= 80),
  intervention_zone_ids int[] not null default '{}',
  price_from            int check (price_from is null or price_from >= 0),
  price_to              int check (price_to is null or price_to >= coalesce(price_from,0)),
  price_unit            text not null default 'prestation' check (price_unit in ('prestation','heure','jour','m2','course','unité')),
  whatsapp              text check (whatsapp is null or whatsapp ~ '^\+?[0-9]{8,15}$'),
  availability          availability_status not null default 'available',
  trust_level           trust_level not null default 'registered',
  listing_status        listing_status not null default 'draft',
  rating_avg            numeric(3,2) not null default 0,
  rating_count         int not null default 0,
  documented_count      int not null default 0,          -- prestations documentées (demandes terminées)
  view_count            int not null default 0,
  approx_lat            numeric(6,2),                    -- ARRONDI à ~1 km : jamais de position exacte
  approx_lng            numeric(6,2),
  is_demo               boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index providers_category_idx  on public.providers(category_id);
create index providers_zone_idx      on public.providers(zone_id);
create index providers_listing_idx   on public.providers(listing_status);
create index providers_trust_idx     on public.providers(trust_level);
create index providers_created_idx   on public.providers(created_at desc);
create index providers_name_trgm     on public.providers using gin (business_name extensions.gin_trgm_ops);
create index providers_skills_gin    on public.providers using gin (skills);
create trigger providers_updated before update on public.providers for each row execute function public.set_updated_at();

create table public.services (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title       text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  price_from  int check (price_from is null or price_from >= 0),
  price_to    int check (price_to is null or price_to >= coalesce(price_from,0)),
  price_unit  text not null default 'prestation' check (price_unit in ('prestation','heure','jour','m2','course','unité')),
  is_active   boolean not null default true,
  moderation  text not null default 'visible' check (moderation in ('visible','hidden')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index services_provider_idx on public.services(provider_id);
create index services_category_idx on public.services(category_id);
create trigger services_updated before update on public.services for each row execute function public.set_updated_at();

create table public.portfolio_items (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  image_path  text not null,               -- chemin dans le bucket public « public-images »
  caption     text check (caption is null or char_length(caption) <= 200),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
create index portfolio_provider_idx on public.portfolio_items(provider_id);

-- ── Demandes de service et propositions ────────────────────────────────
create table public.service_requests (
  id                    uuid primary key default gen_random_uuid(),
  customer_id           uuid not null references public.profiles(id) on delete cascade,
  customer_display_name text not null default '',          -- « Marie K. » (dénormalisé, pas de nom complet exposé)
  title                 text not null check (char_length(title) between 5 and 120),
  description           text not null check (char_length(description) between 10 and 3000),
  category_id           uuid not null references public.categories(id),
  zone_id               int references public.zones(id) on delete set null,
  quartier              text check (quartier is null or char_length(quartier) <= 80),
  budget_min            int check (budget_min is null or budget_min >= 0),
  budget_max            int check (budget_max is null or budget_max >= coalesce(budget_min,0)),
  desired_date          date,
  photos                text[] not null default '{}' check (cardinality(photos) <= 4),
  target_provider_id    uuid references public.providers(id) on delete set null,   -- demande directe
  status                request_status not null default 'open',
  moderation            text not null default 'visible' check (moderation in ('visible','hidden')),
  accepted_proposal_id  uuid,
  completed_at          timestamptz,
  report_count          int not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index requests_customer_idx on public.service_requests(customer_id);
create index requests_category_idx on public.service_requests(category_id, status);
create index requests_target_idx   on public.service_requests(target_provider_id);
create index requests_created_idx  on public.service_requests(created_at desc);
create trigger requests_updated before update on public.service_requests for each row execute function public.set_updated_at();

create table public.proposals (
  id             uuid primary key default gen_random_uuid(),
  request_id     uuid not null references public.service_requests(id) on delete cascade,
  provider_id    uuid not null references public.providers(id) on delete cascade,
  message        text not null check (char_length(message) between 10 and 2000),
  price          int  not null check (price >= 0),
  estimated_days int  check (estimated_days is null or estimated_days between 0 and 365),
  status         proposal_status not null default 'pending',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (request_id, provider_id)
);
create index proposals_provider_idx on public.proposals(provider_id);
create trigger proposals_updated before update on public.proposals for each row execute function public.set_updated_at();
alter table public.service_requests
  add constraint requests_accepted_proposal_fk foreign key (accepted_proposal_id) references public.proposals(id) on delete set null;

create table public.favorites (
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (customer_id, provider_id)
);

create table public.contact_events (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  channel     text not null check (channel in ('whatsapp','request')),
  created_at  timestamptz not null default now()
);
create index contact_events_provider_idx on public.contact_events(provider_id, created_at desc);
create index contact_events_customer_idx on public.contact_events(customer_id, created_at desc);

create table public.profile_views (
  id          bigserial primary key,
  provider_id uuid not null references public.providers(id) on delete cascade,
  day         date not null default current_date,
  visitor_key text not null,                       -- hash salé (aucune donnée personnelle brute)
  unique (provider_id, day, visitor_key)
);

-- ── Avis ───────────────────────────────────────────────────────────────
create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  provider_id  uuid not null references public.providers(id) on delete cascade,
  reviewer_id  uuid not null references public.profiles(id) on delete cascade,
  request_id   uuid not null references public.service_requests(id) on delete cascade,  -- PREUVE d'une prestation enregistrée
  rating       smallint not null check (rating between 1 and 5),
  comment      text not null default '' check (char_length(comment) <= 1500),
  status       review_status not null default 'published',
  report_count int not null default 0,
  created_at   timestamptz not null default now(),
  unique (request_id)                                -- un seul avis par prestation
);
create index reviews_provider_idx on public.reviews(provider_id, status);

-- ── Vérification d'identité ────────────────────────────────────────────
create table public.verification_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  provider_id   uuid not null references public.providers(id) on delete cascade,
  status        verification_status not null default 'pending',
  user_note     text check (user_note is null or char_length(user_note) <= 1000),
  reviewer_id   uuid references public.profiles(id),
  reviewer_note text,
  decided_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index verif_status_idx on public.verification_requests(status, created_at);
create unique index verif_one_open_per_provider on public.verification_requests(provider_id) where status in ('pending','needs_info');

create table public.verification_documents (
  id                      uuid primary key default gen_random_uuid(),
  verification_request_id uuid not null references public.verification_requests(id) on delete cascade,
  user_id                 uuid not null references public.profiles(id) on delete cascade,
  doc_type                text not null check (doc_type in ('id_card','passport','driver_license','selfie','business_proof','other')),
  storage_path            text not null,           -- bucket PRIVÉ « private-documents »
  mime_type               text not null,
  size_bytes              int  not null check (size_bytes > 0 and size_bytes <= 8388608),
  created_at              timestamptz not null default now()
);
create index verif_docs_req_idx on public.verification_documents(verification_request_id);

create table public.verification_history (
  id                      bigserial primary key,
  verification_request_id uuid not null references public.verification_requests(id) on delete cascade,
  actor_id                uuid references public.profiles(id),
  action                  text not null,
  note                    text,
  created_at              timestamptz not null default now()
);

-- ── Signalements, sanctions, anomalies ─────────────────────────────────
create table public.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references public.profiles(id) on delete cascade,
  target_type    report_target not null,
  target_id      uuid not null,
  target_user_id uuid references public.profiles(id) on delete set null,  -- renseigné par trigger
  reason         report_reason not null,
  details        text not null check (char_length(details) between 10 and 3000),
  evidence_paths text[] not null default '{}' check (cardinality(evidence_paths) <= 5),
  status         report_status not null default 'open',
  assigned_to    uuid references public.profiles(id),
  decision       text,
  decision_note  text,
  created_at     timestamptz not null default now(),
  resolved_at    timestamptz
);
create index reports_status_idx on public.reports(status, created_at desc);
create index reports_target_idx on public.reports(target_type, target_id);

create table public.report_events (
  id        bigserial primary key,
  report_id uuid not null references public.reports(id) on delete cascade,
  actor_id  uuid references public.profiles(id),
  action    text not null,
  note      text,
  created_at timestamptz not null default now()
);

create table public.sanctions (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.profiles(id) on delete cascade,
  kind                  text not null check (kind in ('suspension','ban')),
  reason                text not null check (char_length(reason) >= 10),     -- justification OBLIGATOIRE
  report_id             uuid references public.reports(id) on delete set null,
  issued_by             uuid not null references public.profiles(id),
  starts_at             timestamptz not null default now(),
  ends_at               timestamptz,
  lifted_at             timestamptz,
  lifted_by             uuid references public.profiles(id),
  appeal_status         text not null default 'none' check (appeal_status in ('none','pending','accepted','rejected')),
  appeal_message        text check (appeal_message is null or char_length(appeal_message) <= 2000),
  appeal_decision_note  text,
  created_at            timestamptz not null default now()
);
create index sanctions_user_idx on public.sanctions(user_id, created_at desc);

create table public.anomaly_flags (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null,
  subject_type text not null,
  subject_id   uuid not null,
  details      jsonb not null default '{}',
  status       text not null default 'open' check (status in ('open','dismissed','actioned')),
  created_at   timestamptz not null default now(),
  unique (kind, subject_type, subject_id, status)
);

-- ── Abonnements, paiements, promotions ─────────────────────────────────
create table public.plans (
  code        text primary key check (code in ('free','premium','promotion')),
  name        text not null,
  price_fcfa  int  not null check (price_fcfa >= 0),
  period      text not null check (period in ('month','week','none')),
  features    jsonb not null default '[]',
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  updated_at  timestamptz not null default now()
);

create table public.payments (
  id                 uuid primary key default gen_random_uuid(),
  provider_id        uuid not null references public.providers(id) on delete cascade,
  user_id            uuid not null references public.profiles(id) on delete cascade,
  purpose            text not null check (purpose in ('subscription','promotion')),
  plan_code          text not null references public.plans(code),
  amount_fcfa        int  not null check (amount_fcfa >= 0),
  currency           text not null default 'XAF',
  method             text not null default 'mobile_money_manuel' check (method in ('mobile_money_manuel','especes','autre')),
  provider_reference text check (provider_reference is null or char_length(provider_reference) <= 80),
  status             payment_status not null default 'pending',
  invoice_number     text unique,
  confirmed_by       uuid references public.profiles(id),
  confirmed_at       timestamptz,
  note               text,
  created_at         timestamptz not null default now()
);
create index payments_provider_idx on public.payments(provider_id, created_at desc);
create index payments_status_idx   on public.payments(status);

create table public.subscriptions (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  plan_code   text not null references public.plans(code),
  status      text not null default 'pending' check (status in ('pending','active','expired','cancelled')),
  starts_at   timestamptz,
  expires_at  timestamptz,
  payment_id  uuid references public.payments(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index subs_provider_idx on public.subscriptions(provider_id, status, expires_at);

create table public.promotions (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  service_id  uuid references public.services(id) on delete set null,
  category_id uuid not null references public.categories(id),
  weeks       int  not null check (weeks between 1 and 26),
  price_fcfa  int  not null check (price_fcfa >= 0),
  status      text not null default 'pending' check (status in ('pending','active','expired','rejected','cancelled')),
  starts_at   timestamptz,
  ends_at     timestamptz,
  payment_id  uuid references public.payments(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index promotions_active_idx on public.promotions(category_id, status, ends_at);

-- ── Notifications, emails, audit, contenus, paramètres ─────────────────
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  type       text not null check (type in ('new_request','new_proposal','proposal_update','review','verification','security','subscription','report','system')),
  title      text not null,
  body       text not null default '',
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, read_at, created_at desc);

create table public.email_outbox (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete cascade,
  to_email   text not null,
  subject    text not null,
  body       text not null,
  status     text not null default 'queued' check (status in ('queued','sent','failed')),
  attempts   int not null default 0,
  error      text,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);
create index email_outbox_status_idx on public.email_outbox(status, created_at);

create table public.admin_logs (
  id          bigserial primary key,
  actor_id    uuid references public.profiles(id) on delete set null,
  action      text not null,
  entity_type text,
  entity_id   text,
  details     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index admin_logs_created_idx on public.admin_logs(created_at desc);

create table public.faqs (
  id           serial primary key,
  question     text not null,
  answer       text not null,
  sort_order   int not null default 0,
  is_published boolean not null default true
);

create table public.testimonials (       -- UNIQUEMENT de vrais utilisateurs, validés par un humain
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid not null references public.profiles(id) on delete cascade,
  display_name text not null,
  body         text not null check (char_length(body) between 20 and 600),
  status       text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at   timestamptz not null default now(),
  unique (author_id)
);

create table public.site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table public.rate_limits (
  key          text not null,
  window_start timestamptz not null,
  hits         int not null default 1,
  primary key (key, window_start)
);
