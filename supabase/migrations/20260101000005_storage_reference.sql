-- ════════════════════════════════════════════════════════════════════════
-- CONGO CONNECT — Migration 5/5 : stockage, messages de contact, données de RÉFÉRENCE
-- (zones, catégories, offres, paramètres, FAQ). Aucune donnée de démonstration ici :
-- les profils de test se créent à part avec `npm run seed:demo` (marqués is_demo).
-- ════════════════════════════════════════════════════════════════════════

-- ── Messages du formulaire de contact (insérés côté serveur après anti-spam) ──
create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 100),
  email      text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  subject    text not null check (char_length(subject) between 3 and 150),
  message    text not null check (char_length(message) between 10 and 4000),
  status     text not null default 'new' check (status in ('new','read','done')),
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create policy contact_read   on public.contact_messages for select using (public.is_staff());
create policy contact_update on public.contact_messages for update using (public.is_manager() or public.is_moderator()) with check (true);
revoke all on public.contact_messages from anon;

-- ── Buckets ────────────────────────────────────────────────────────────
-- public-images     : avatars et galerie (publics). Chemin : <user_id>/<type>/<fichier>
-- private-documents : pièces d'identité et preuves de signalement (PRIVÉ, URLs signées courtes)
-- request-photos    : photos jointes aux demandes (PRIVÉ, visibles du client et des prestataires concernés)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('public-images',     'public-images',     true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('private-documents', 'private-documents', false, 8388608, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('request-photos',    'request-photos',    false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- public-images : lecture via URL publique (pas de politique SELECT = pas de listing du bucket)
create policy "pubimg_own_select" on storage.objects for select to authenticated
  using (bucket_id = 'public-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pubimg_own_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pubimg_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'public-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pubimg_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'public-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- private-documents : propriétaire + modérateurs uniquement
create policy "privdoc_select" on storage.objects for select to authenticated
  using (bucket_id = 'private-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_moderator()));
create policy "privdoc_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'private-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "privdoc_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- request-photos : client propriétaire, prestataires autorisés à voir la demande, équipe
create policy "reqphoto_select" on storage.objects for select to authenticated
  using (bucket_id = 'request-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_staff()
    or exists (select 1 from public.service_requests r where name = any(r.photos) and public.can_provider_see_request(r.id))));
create policy "reqphoto_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'request-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "reqphoto_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'request-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ════════════════════════════════════════════════════════════════════════
-- Données de référence
-- ════════════════════════════════════════════════════════════════════════
insert into public.zones (city, name, slug) values
  ('Brazzaville','Makélékélé (1er)','brazzaville-makelekele'),
  ('Brazzaville','Bacongo (2e)','brazzaville-bacongo'),
  ('Brazzaville','Poto-Poto (3e)','brazzaville-poto-poto'),
  ('Brazzaville','Moungali (4e)','brazzaville-moungali'),
  ('Brazzaville','Ouenzé (5e)','brazzaville-ouenze'),
  ('Brazzaville','Talangaï (6e)','brazzaville-talangai'),
  ('Brazzaville','Mfilou (7e)','brazzaville-mfilou'),
  ('Brazzaville','Madibou (8e)','brazzaville-madibou'),
  ('Brazzaville','Djiri (9e)','brazzaville-djiri'),
  ('Pointe-Noire','Lumumba (1er)','pointe-noire-lumumba'),
  ('Pointe-Noire','Mvou-Mvou (2e)','pointe-noire-mvou-mvou'),
  ('Pointe-Noire','Tié-Tié (3e)','pointe-noire-tie-tie'),
  ('Pointe-Noire','Loandjili (4e)','pointe-noire-loandjili'),
  ('Pointe-Noire','Mongo-Mpoukou (5e)','pointe-noire-mongo-mpoukou'),
  ('Pointe-Noire','Ngoyo (6e)','pointe-noire-ngoyo')
on conflict (slug) do nothing;

-- 10 catégories racines
insert into public.categories (slug, name, description, icon, image, sort_order) values
  ('batiment-depannage','Bâtiment et dépannage','Plombiers, électriciens, maçons et artisans du bâtiment pour vos travaux et dépannages urgents.','hammer','12-maconnerie.jpg',1),
  ('informatique-technologie','Informatique et technologie','Dépannage d''ordinateurs, réseaux, installation, développement web et assistance numérique.','laptop','03-informatique.jpg',2),
  ('beaute-esthetique','Beauté et esthétique','Coiffeurs, maquilleurs et spécialistes de la beauté, à domicile ou en salon.','scissors','04-coiffure.jpg',3),
  ('photographie-video','Photographie et vidéo','Photographes et vidéastes pour mariages, portraits, produits et événements.','camera','05-photographie.jpg',4),
  ('mode-couture','Mode et couture','Couturiers, stylistes et retoucheurs : sur-mesure, pagnes, retouches et créations.','shirt','06-couture.jpg',5),
  ('education-formation','Éducation et formation','Cours particuliers, soutien scolaire et formations professionnelles.','graduation-cap','08-cours-particuliers.jpg',6),
  ('entretien-nettoyage','Entretien et nettoyage','Ménage, nettoyage de bureaux, de logements et entretien régulier.','spray-can','07-nettoyage.jpg',7),
  ('evenementiel','Événementiel','Décoration, organisation et animation pour mariages, anniversaires et cérémonies.','party-popper','10-decoration-evenementielle.jpg',8),
  ('automobile','Automobile','Mécaniciens, électriciens auto et dépannage de véhicules.','car','09-mecanique.jpg',9),
  ('transport-livraison','Transport et livraison','Livreurs, coursiers et transporteurs pour vos colis et déménagements.','truck','11-livraison.jpg',10)
on conflict (slug) do nothing;

-- 12 métiers illustrés (une image par métier) rattachés à leur catégorie
insert into public.categories (slug, name, description, icon, image, parent_id, sort_order)
select v.slug, v.name, v.description, v.icon, v.image, p.id, v.ord
from (values
  ('plomberie','Plomberie','Fuites, installations sanitaires, chauffe-eau, canalisations.','droplets','01-plomberie.jpg','batiment-depannage',1),
  ('electricite','Électricité','Installations, dépannage, mise aux normes et câblage.','zap','02-electricite.jpg','batiment-depannage',2),
  ('maconnerie','Maçonnerie','Construction, rénovation, carrelage, enduits et gros œuvre.','brick-wall','12-maconnerie.jpg','batiment-depannage',3),
  ('informatique','Informatique','Réparation, installation, réseaux et assistance informatique.','laptop','03-informatique.jpg','informatique-technologie',1),
  ('coiffure','Coiffure','Coupes, tresses, soins et coiffure à domicile ou en salon.','scissors','04-coiffure.jpg','beaute-esthetique',1),
  ('photographie','Photographie','Portraits, événements, reportages et photos de produits.','camera','05-photographie.jpg','photographie-video',1),
  ('couture','Couture','Vêtements sur mesure, retouches et créations en tissus africains.','shirt','06-couture.jpg','mode-couture',1),
  ('cours-particuliers','Cours particuliers','Soutien scolaire, langues et préparation aux examens.','graduation-cap','08-cours-particuliers.jpg','education-formation',1),
  ('nettoyage','Nettoyage','Ménage à domicile, bureaux et nettoyage après travaux.','spray-can','07-nettoyage.jpg','entretien-nettoyage',1),
  ('decoration-evenementielle','Décoration événementielle','Décoration florale et scénographie pour vos réceptions.','flower-2','10-decoration-evenementielle.jpg','evenementiel',1),
  ('mecanique','Mécanique','Entretien, diagnostic et réparation automobile.','wrench','09-mecanique.jpg','automobile',1),
  ('livraison','Livraison','Livraison de repas, colis et courses en moto ou véhicule.','bike','11-livraison.jpg','transport-livraison',1)
) as v(slug, name, description, icon, image, parent_slug, ord)
join public.categories p on p.slug = v.parent_slug
on conflict (slug) do nothing;

-- Offres (prix modifiables depuis l'administration)
insert into public.plans (code, name, price_fcfa, period, features, sort_order) values
  ('free','Gratuit',0,'none','["Création de profil","Présentation des services","Réception des demandes","Contact client","Galerie de 6 photos"]',1),
  ('premium','Premium',2000,'month','["Profil mis en avant selon des critères transparents","Galerie étendue (30 photos)","Statistiques détaillées","Outils supplémentaires","Visibilité améliorée"]',2),
  ('promotion','Promotion',500,'week','["Mise en avant d''un service","Promotion dans une catégorie","Étiquette « Sponsorisé » visible","À partir de 500 FCFA par semaine"]',3)
on conflict (code) do nothing;

insert into public.site_settings (key, value) values
  ('email_enabled','false'),                -- passer à true UNIQUEMENT après configuration de RESEND_API_KEY
  ('portfolio_limit_free','6'),
  ('portfolio_limit_premium','30'),
  ('recommended_min_documented','3'),
  ('recommended_min_reviews','3'),
  ('recommended_min_rating','4.0'),
  ('contact_email','""'),
  ('support_whatsapp','""'),
  ('facebook_url','""'),
  ('instagram_url','""'),
  ('tiktok_url','""')
on conflict (key) do nothing;

insert into public.faqs (question, answer, sort_order) values
  ('Qu''est-ce que CONGO CONNECT ?','CONGO CONNECT est une plateforme de mise en relation entre des personnes qui cherchent un service (plomberie, informatique, couture, livraison…) et des professionnels capables de le réaliser, à Brazzaville, Pointe-Noire et bientôt ailleurs.',1),
  ('Est-ce gratuit pour les clients ?','Oui. Créer un compte, chercher un professionnel, publier une demande et le contacter est gratuit pour les clients.',2),
  ('Comment sont vérifiés les professionnels ?','Il existe trois niveaux : profil inscrit (identité non vérifiée), identité vérifiée (téléphone contrôlé par code OTP et pièce d''identité examinée manuellement par un administrateur) et professionnel recommandé (identité vérifiée, prestations documentées et historique positif). Le badge indique uniquement les contrôles réellement effectués : il ne constitue pas une garantie absolue.',3),
  ('Un abonnement payant donne-t-il le badge « vérifié » ?','Non, jamais. La vérification est indépendante de tout paiement. Un abonnement ou une promotion améliore seulement la visibilité, et les profils mis en avant sont clairement étiquetés.',4),
  ('Comment les paiements se passent-ils ?','Au lancement, le client et le prestataire conviennent directement du paiement entre eux. CONGO CONNECT ne conserve aucun fonds et n''a pas de portefeuille interne. Restez prudent : ne payez jamais l''intégralité à l''avance à un inconnu. Des solutions comme le Mobile Money pourront être intégrées plus tard.',5),
  ('Comment laisser un avis ?','Un avis ne peut être publié que par un client dont la demande a été acceptée puis marquée comme terminée sur la plateforme. L''auto-évaluation est impossible et les avis abusifs peuvent être signalés.',6),
  ('Que faire en cas d''arnaque ou de comportement suspect ?','Utilisez le bouton « Signaler » présent sur chaque profil, ou le Centre de sécurité. Chaque signalement ouvre un dossier examiné par un humain. Vous pouvez joindre des preuves.',7),
  ('Comment devenir prestataire ?','Créez un compte prestataire, complétez votre profil (métier, zone, tarifs indicatifs, photos de réalisations) puis publiez-le. Vous pouvez ensuite demander la vérification d''identité depuis votre espace.',8)
on conflict do nothing;
