# CONGO CONNECT — Services (3 applications connectées)

Place de marché de services locaux pour le Congo-Brazzaville. Le site est séparé en **3 applications indépendantes** qui partagent **la même base Supabase** et un paquet de code commun.

| App | Dossier | Port local | Rôle |
|---|---|---|---|
| **Client** | `apps/client` | 3000 | Trouver un professionnel, demander un devis, avis, signalements |
| **Pro** | `apps/pro` | 3001 | Landing pro, inscription, profil, services, galerie, propositions, offres |
| **Admin** | `apps/admin` | 3002 | Modération, vérifications, sanctions, journal — zone isolée |
| (partagé) | `packages/core` | — | Composants, actions serveur, accès Supabase, styles |

Liaison : sur l'app Client, le lien **« Vous êtes un(e) professionnel(le) ? »** (en-tête, pied de page, page de connexion) mène à l'app Pro. Un utilisateur dont le rôle ne correspond pas à l'app où il se connecte est redirigé vers la bonne app. L'admin n'est liée depuis aucune page publique.

## 1. Prérequis

- Node.js 20+ et npm 10+
- Un projet Supabase (gratuit suffisant pour démarrer)

## 2. Installation

```bash
npm install
cp .env.example .env.local     # UN SEUL fichier, à la racine, lu par les 3 apps
```

Renseignez dans `.env.local` : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement, jamais exposée au navigateur), `HASH_SALT`, et les URL des 3 apps (`NEXT_PUBLIC_CLIENT_URL`, `NEXT_PUBLIC_PRO_URL`, `NEXT_PUBLIC_ADMIN_URL`).

## 3. Base de données

Dans le SQL Editor de Supabase, exécuter dans l'ordre les 5 fichiers de `supabase/migrations/`. Tester la logique SQL localement (sans Supabase) : `npm run db:test` (119 assertions, PGlite).

## 4. Authentification Supabase

Authentication → URL Configuration : ajouter **les trois** redirections
`http://localhost:3000/auth/callback`, `http://localhost:3001/auth/callback`, `http://localhost:3002/auth/callback` (puis les URL de production équivalentes).

## 5. Lancer

```bash
npm run dev:client   # http://localhost:3000
npm run dev:pro      # http://localhost:3001
npm run dev:admin    # http://localhost:3002
```

Créer le premier administrateur : `npm run create:admin -- email@exemple.com` (service role requise). Données de test : `npm run seed:demo` / `npm run purge:demo` (4 prestataires marqués « [DÉMO] », aucun faux avis).

## 6. Session partagée Client ↔ Pro (optionnel)

- **Sans `NEXT_PUBLIC_COOKIE_DOMAIN`** (défaut) : chaque app a sa session. Un pro qui clique le lien depuis le Client doit se connecter une fois sur l'app Pro.
- **Avec `NEXT_PUBLIC_COOKIE_DOMAIN=.votredomaine.com`** (apps sur des sous-domaines, ex. `pro.votredomaine.com`) : la session Client/Pro est partagée et la bascule est immédiate. Compromis : un cookie de session commun à plusieurs sous-domaines.
- **L'admin n'utilise jamais ce partage** : cookie distinct, limité à son hôte.

## 7. Déploiement (Vercel, 3 projets)

Un projet Vercel par app, même dépôt : *Root Directory* = `apps/client`, `apps/pro`, `apps/admin` ; installation depuis la racine (workspaces). Variables d'environnement identiques (mêmes clés Supabase, URL de production des 3 apps). Le cron d'e-mails (`apps/admin/vercel.json`) ne tourne que sur l'admin ; il requiert `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`.

## 8. Sécurité de l'isolation

- Routes séparées par app : `/admin` et `/espace-prestataire` n'existent pas (404) sur l'app Client ; `/categories` n'existe pas sur Pro.
- Admin : `X-Robots-Tag: noindex`, `Cache-Control: no-store`, `robots.txt` interdisant tout, pas d'inscription, inscription du rôle admin refusée.
- RLS sur toutes les tables ; documents privés (vérification) dans un bucket privé distinct des images publiques ; aucune clé secrète côté navigateur.

## 9. Limites connues (honnêteté)

- **Non testé contre un Supabase réel** : la logique SQL est testée sur PGlite (119/119), les 3 apps compilent et leur isolation est vérifiée, mais le parcours complet avec vos clés reste à valider chez vous.
- **Délai inter-apps** : les pages publiques du Client sont en cache ISR (60 s) ; une modification faite côté Pro ou Admin y apparaît en ≤ 1 minute.
- **SMS/OTP téléphone** : nécessite d'activer un fournisseur SMS dans Supabase (non inclus).
- **Carte OpenStreetMap** : non implémentée (aucune position exacte n'est exposée).
- **Multilingue** : structure seulement, contenus en français.
- **Pages légales** : modèles à faire valider par un juriste.
- **CSP** : `'unsafe-inline'` pour les scripts (pas de nonce).
- **Offres** : Gratuit / Premium 2000 / Promotion 500. Les paliers du dossier (Starter / Business / 10 000 FCFA) ne sont pas appliqués ; les modules Market et Pro du dossier ne sont pas construits.
- **Paiements** : directs entre les parties, aucun portefeuille ; aucun badge « vérifié » n'est vendable.
- Test en `next start` sur http://localhost : la directive CSP `upgrade-insecure-requests` peut provoquer des erreurs SSL sur certaines requêtes ; sans effet en HTTPS.


## Mises à jour (sécurité, périmètre, design)

- **Périmètre pilote : Brazzaville uniquement** (9 arrondissements). Migration `…08_brazzaville_only.sql` : zones de Pointe-Noire désactivées (`is_active=false`, réversible).
- **Offres/abonnements désactivés par défaut** : interrupteur `subscriptions_enabled` (migration `…06`), activable par le super-administrateur dans *Admin → Abonnements*. Tant qu'il est off, aucune page/ligne de facturation n'est accessible (UI + triggers SQL).
- **Double authentification (TOTP) obligatoire pour le personnel** (migration `…07`) : premier accès via `/mfa` dans l'app admin (QR code). En cas de perte du second facteur, la récupération se fait par le tableau de bord Supabase (retrait du facteur).
- **`SUPABASE_SERVICE_ROLE_KEY` requise en production** : le limiteur de débit refuse les requêtes s'il ne peut pas compter (fail-closed).
- **Design** : thème crème / bleu marine / or, logo officiel dans `apps/*/public/images/`. Accueil client minimal (recherche par listes déroulantes métier + arrondissement) ; filtres avancés repliés.
- Tests SQL : `npm run db:test` (131 tests).
