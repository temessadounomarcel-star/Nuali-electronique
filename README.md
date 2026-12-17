# NUALI ELECTRONIQUE

Boutique en ligne d'électronique : ordinateurs, smartphones, tablettes, audio, câbles et connectique, objets connectés.
Vitrine publique, espace client et back-office complet (catalogue, stock, commandes, clients, promotions, personnel).

Le projet reprend la pile et les conventions de JDS-Site (Spring Boot + React), adaptées à un catalogue
d'électronique : catégories hiérarchiques, fiches techniques dynamiques par catégorie, variantes avec stock propre.

## Fonctionnalités

**Vitrine**
- Accueil : bannières, univers, promotions, nouveautés, meilleures ventes, marques.
- Catalogue avec filtres (catégorie, marque, prix, disponibilité, promotion, caractéristiques techniques), tri, pagination,
  vue grille ou liste, recherche instantanée avec suggestions.
- Fiche produit : galerie, variantes (couleur, capacité…), stock en temps réel, caractéristiques, avis clients, produits similaires.
- Panier (invité ou connecté, fusionné à la connexion), code promo, choix de la livraison, commande en paiement à la livraison.
- Suivi de commande public par code de suivi.

**Espace client** : inscription avec vérification de l'e-mail, connexion, mot de passe oublié, profil, mot de passe,
commandes et suivi, annulation tant que la commande est en attente, adresses, favoris, avis.

**Administration** (`/admin`) :
- tableau de bord (chiffre d'affaires, commandes, stock faible, graphique des ventes) ;
- produits (variantes, photos, fiche technique selon la catégorie), catégories et sous-catégories (ordre, image,
  modèle de caractéristiques), caractéristiques, marques, bannières ;
- stock (état, alertes, entrées, sorties, ajustements d'inventaire, historique) ;
- commandes (cycle `PENDING → CONFIRMED → PREPARING → SHIPPED → DELIVERED`, `CANCELLED`, paiement, impression) ;
- clients, avis, promotions et codes promo, zones de livraison, paramètres de la boutique ;
- personnel, rôles et matrice des permissions, journal d'audit.

## Technologies

| Couche | Choix |
|---|---|
| Backend | Java 21, Spring Boot 3.5, Spring Security (JWT HS256), Spring Data JPA, Flyway, Bean Validation, springdoc |
| Données | MySQL 8.4 (schéma versionné par Flyway), Redis 7 (jetons de renouvellement, cache du catalogue, limitation des connexions, liens à usage unique) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Zustand, React Router, React Hook Form + Zod, Framer Motion, Lucide |
| Tests | JUnit 5, Spring MockMvc, Testcontainers (MySQL + Redis réels) ; Vitest + Testing Library |
| Exécution | Docker Compose : MySQL, Redis, Mailpit, backend, frontend (Nginx, sert aussi l'API en reverse proxy) |

## Architecture

```
nuali-electronique/
├── backend/                 API Spring Boot (com.nuali)
│   ├── src/main/java/com/nuali/
│   │   ├── config/          sécurité, cache Redis, initialisation (super admin, catalogue de démonstration)
│   │   ├── controller/      API publique, compte client, admin/ (une classe par domaine, @PreAuthorize)
│   │   ├── service/         règles métier (catalogue, panier, commande, stock, promotions, e-mails…)
│   │   ├── entity/ repository/ dto/ mapper/ enums/ security/ validation/ util/ exception/
│   └── src/main/resources/db/migration/   V1 schéma, V2 données de référence
├── frontend/                application React (vitrine, compte, admin) + nginx.conf
├── docs/architecture.md     modèle de données, sécurité, permissions, API
├── scripts/init-env.*       génération du .env avec des secrets aléatoires
└── docker-compose.yml
```

Le navigateur ne parle qu'à Nginx (port 8090) : `/` sert l'application, `/api/` et `/uploads/` sont relayés au backend.
Détails : [docs/architecture.md](docs/architecture.md).

## Prérequis

- Docker Desktop (ou Docker Engine + Compose v2). C'est tout pour lancer le site.
- Pour développer hors conteneurs : Node.js 20+ (frontend) et, pour le backend, Java 21 + Maven 3.9
  (ou l'image Docker `maven:3.9-eclipse-temurin-21`, voir « Tests »).

## Installation et lancement

```bash
# 1. Générer le fichier .env (secrets aléatoires, jamais versionné)
sh scripts/init-env.sh            # Windows : powershell -File scripts/init-env.ps1

# 2. Renseigner dans .env le premier super administrateur
#    ADMIN_BOOTSTRAP_EMAIL=...      ADMIN_BOOTSTRAP_PASSWORD=...   (8 caractères min., lettres et chiffres)
#    et, pour un premier essai, DEMO_DATA=true

# 3. Construire et démarrer
docker compose up -d --build
```

| Adresse | Rôle |
|---|---|
| http://localhost:8090 | Boutique |
| http://localhost:8090/admin | Administration |
| http://localhost:8026 | Mailpit : e-mails envoyés en local (vérification, mot de passe, commandes) |
| http://localhost:8081 | phpMyAdmin : visualisation de la base (utilisateur `MYSQL_USER` / `MYSQL_PASSWORD` du `.env`) |
| http://localhost:8090/swagger-ui.html | Documentation de l'API (si `API_DOCS_ENABLED=true`) |

Accès depuis le réseau local (téléphone, autre poste) : ajoutez `http://<IP-du-poste>:8090` à `CORS_ALLOWED_ORIGINS`
et mettez cette adresse dans `FRONTEND_URL` (utilisée dans les liens des e-mails), puis `docker compose up -d`.

### Création de l'administrateur

Au démarrage, si **aucun compte du personnel n'existe**, le backend crée un super administrateur avec
`ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD`. Connectez-vous sur `/connexion` (page unique pour clients, équipe et livreurs), changez le mot de passe
depuis « Mon profil », puis créez les autres comptes dans **Personnel** (rôles Administrateur, Gestionnaire de stock,
Gestionnaire des commandes ou rôles personnalisés). Les variables peuvent ensuite être vidées.

### Catalogue de démonstration

`DEMO_DATA=true` crée au premier démarrage (base sans produit) 18 marques, 25 produits avec variantes, stock initial,
une promotion de lancement et le code `BIENVENUE10`. Les produits n'ont pas de photos : ajoutez-les depuis l'admin.
Laissez `DEMO_DATA=false` en production.

## Base de données

- Schéma créé et versionné par Flyway (`backend/src/main/resources/db/migration`), validé par Hibernate
  (`ddl-auto: validate`) : toute évolution passe par un nouveau fichier `V3__...sql`.
- `V2` insère les données de référence : rôles et permissions, arborescence des catégories (5 univers, 50 sous-catégories),
  caractéristiques techniques et leurs modèles par catégorie, zones de livraison, paramètres.
- Données persistées dans les volumes Docker `mysql-data`, `redis-data` et `uploads` (photos).
  `docker compose down` les conserve ; `docker compose down -v` **efface tout**.

Sauvegarde : `docker compose exec mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" nuali' > sauvegarde.sql`

## Variables d'environnement

Toutes sont documentées dans [.env.example](.env.example). Les principales :

| Variable | Rôle |
|---|---|
| `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET` | Secrets (générés par `init-env`) ; `JWT_SECRET` ≥ 32 caractères |
| `APP_PORT` | Port publié de la boutique (8090) |
| `FRONTEND_URL` | Adresse publique du site, utilisée dans les liens des e-mails |
| `CORS_ALLOWED_ORIGINS` | Origines autorisées, séparées par des virgules |
| `COOKIE_SECURE` | `true` obligatoire derrière HTTPS |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` | Premier super administrateur |
| `DEMO_DATA` | Catalogue de démonstration |
| `MAIL_*` | Serveur SMTP (Mailpit par défaut) |
| `AUTH_MAX_LOGIN_ATTEMPTS`, `AUTH_LOGIN_LOCK_DURATION` | Blocage après échecs de connexion |
| `GOOGLE_CLIENT_ID` | Connexion avec Google (ID client OAuth « Application Web », origine = adresse du site) ; vide = bouton masqué |

Les réglages de la boutique (nom, devise, seuil de livraison offerte, quantité maximale par article, coordonnées,
bandeau d'annonce) se modifient dans **Admin → Paramètres** ; les frais de livraison dans **Admin → Livraison**.

## Développement

**Frontend avec rechargement à chaud** (la pile Docker doit tourner : Vite relaie `/api` et `/uploads` vers le port 8090) :

```bash
cd frontend
npm ci
npm run dev        # http://localhost:5173
```

**Backend hors conteneur** : MySQL et Redis ne sont pas publiés sur l'hôte par défaut. Fournissez une instance
locale (ou ajoutez des `ports` dans un `docker-compose.override.yml`), puis :

```bash
cd backend
DB_HOST=localhost DB_PASSWORD=... REDIS_PASSWORD=... JWT_SECRET=... mvn spring-boot:run   # profil dev, port 8080
```

## Tests

```bash
# Backend : tests unitaires + intégration (MySQL et Redis réels via Testcontainers, Docker requis)
cd backend && mvn verify

# Sans Java installé, dans Docker :
docker run --rm -v "$PWD":/src -w /src -v nuali-m2:/root/.m2 \
  -v /var/run/docker.sock:/var/run/docker.sock -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal \
  maven:3.9-eclipse-temurin-21 mvn verify

# Frontend
cd frontend && npm test && npm run lint && npm run build
```

Les tests d'intégration couvrent : routes publiques et protégées, inscription, vérification d'e-mail et rotation du
jeton de renouvellement, commande avec décrément du stock et refus de la survente, transitions de statut, annulation
avec restitution du stock, codes promo, permissions par rôle, administration du catalogue et de la promotion.

## Ports

| Service | Port |
|---|---|
| Boutique (Nginx) | 8090 (`APP_PORT`) |
| Mailpit | 8026 (`MAILPIT_UI_PORT`, lié à 127.0.0.1) |
| phpMyAdmin | 8081 (`PHPMYADMIN_PORT`, lié à 127.0.0.1) |
| Backend | 8080, interne au réseau Docker |
| MySQL / Redis | internes au réseau Docker |
| Vite (développement) | 5173 |

## Sécurité

- Aucun secret dans le dépôt : tout passe par `.env` (ignoré par Git).
- Jeton d'accès de 15 minutes gardé en mémoire ; jeton de renouvellement en cookie `HttpOnly`, `SameSite=Strict`,
  limité à `/api/auth`, renouvelé à chaque usage et révocable (Redis).
- Mots de passe BCrypt, blocage après échecs répétés, liens de vérification et de réinitialisation à usage unique.
- Contrôle d'accès côté serveur sur chaque route d'administration (permissions stockées en base, modifiables par rôle).
- Photos vérifiées par leur contenu réel (pas seulement l'extension), renommées aléatoirement.
- En-têtes Nginx stricts (CSP sans ressource tierce, `X-Frame-Options`, `nosniff`…), journal d'audit des actions sensibles.

## Paiement

Le paiement se fait à la livraison. Le statut de paiement passe à « payé » quand la commande est livrée, et peut
être corrigé par un gestionnaire des commandes. Aucun paiement en ligne n'est intégré.
