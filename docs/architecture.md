# Architecture technique

## Vue d'ensemble

```
Navigateur ──► Nginx (frontend, port 8090)
                 ├─ /            application React (fichiers statiques, CSP stricte)
                 ├─ /api/        ──► backend Spring Boot (8080)
                 └─ /uploads/    ──► backend (photos produits, marques, catégories, bannières)
backend ──► MySQL 8.4   données métier (schéma Flyway)
        ──► Redis 7     jetons de renouvellement, cache du catalogue, tentatives de connexion, liens à usage unique
        ──► SMTP        Mailpit en local
```

Le backend est sans état HTTP : l'identité vient du jeton d'accès JWT envoyé en `Authorization: Bearer`.

## Modèle de données (31 tables)

| Domaine | Tables |
|---|---|
| Comptes et droits | `users` (clients et personnel, une seule table), `roles`, `permissions`, `role_permissions`, `addresses` |
| Catalogue | `categories` (arborescence par `parent_id`), `brands`, `products`, `product_categories`, `product_variants`, `product_images` |
| Fiches techniques | `attributes` (type TEXT, NUMBER, BOOLEAN, SELECT ; unité ; filtrable), `category_attributes` (modèle par catégorie, ordonné), `attribute_values` (valeur par produit) |
| Stock | `inventory` (une ligne par variante), `stock_movements` (IN, OUT, ADJUSTMENT, SALE, RETURN, avec quantité avant / après) |
| Ventes | `carts`, `cart_items`, `orders`, `order_items` (copie du nom, du SKU et du prix au moment de l'achat), `order_status_history`, `payments` |
| Marketing | `promotions`, `promotion_products`, `coupons`, `banners`, `reviews`, `favorites` |
| Configuration | `delivery_zones`, `settings` (clé / valeur), `audit_logs` |

Principes :
- **Le stock appartient à la variante** (couleur, capacité…), pas au produit. Le stock d'un produit est la somme de ses variantes.
- **Toute variation de stock est un mouvement** tracé (utilisateur, commande liée, motif). Aucune écriture directe.
- **Une commande fige ses lignes** : renommer ou supprimer un produit ne modifie pas l'historique.
- **Les caractéristiques suivent la catégorie** : le formulaire produit de l'admin affiche le modèle de la catégorie
  choisie ; les caractéristiques marquées « filtrables » deviennent des filtres du catalogue.

## Règles métier

**Commande** (`CheckoutService`) — dans une transaction :
1. verrouillage pessimiste des lignes `inventory` concernées (pas de survente en cas d'achats simultanés) ;
2. prix recalculés côté serveur (promotion en cours la plus avantageuse par produit, puis code promo) ;
3. frais de la zone de livraison, gratuits au-delà du seuil défini dans les paramètres ;
4. création de la commande, mouvements `SALE`, paiement `CASH_ON_DELIVERY` en attente, e-mail de confirmation.

**Cycle de vie** : `PENDING → CONFIRMED → PREPARING → SHIPPED → DELIVERED`, `CANCELLED` possible avant la livraison.
Toute autre transition est refusée (422). L'annulation restitue le stock (mouvements `RETURN`) ; la livraison marque
le paiement `PAID`. Le client peut annuler lui-même tant que la commande est `PENDING`.

**Codes promo** : pourcentage ou montant fixe, minimum de commande, plafond de remise, période, nombre d'utilisations
total et par client.

## Sécurité

| Sujet | Mise en œuvre |
|---|---|
| Authentification | JWT HS256 (15 min) en mémoire côté client ; jeton de renouvellement opaque en cookie `nuali_refresh` (`HttpOnly`, `SameSite=Strict`, `Path=/api/auth`), stocké haché dans Redis, renouvelé à chaque usage |
| CSRF | `POST /api/auth/refresh` exige l'en-tête `X-Nuali-Client` ; les autres routes n'utilisent pas de cookie |
| Espaces séparés | une connexion précise l'espace (`CUSTOMER` ou `STAFF`) : un client ne peut pas ouvrir l'admin et inversement |
| Autorisations | `/api/me/**` réservé aux clients, `/api/admin/**` au personnel, puis `@PreAuthorize` par permission sur chaque route |
| Mots de passe | BCrypt ; 8 caractères minimum dont une lettre et un chiffre ; blocage après 5 échecs pendant 10 minutes |
| Fichiers | type vérifié sur le contenu (JPEG, PNG, WebP, GIF), nom aléatoire, taille limitée |
| Erreurs | format ProblemDetail (RFC 9457) avec un `code` stable (`STOCK_INSUFFISANT`, `EMAIL_NON_VERIFIE`, …) |
| Traçabilité | `audit_logs` : connexions du personnel, créations, modifications, suppressions, changements de statut |

### Rôles et permissions par défaut

Les permissions sont en base ; les rôles se modifient dans **Admin → Personnel → Rôles** (sauf le super administrateur).

| Permission | Super admin | Admin | Stock | Commandes |
|---|:-:|:-:|:-:|:-:|
| `DASHBOARD_VIEW` tableau de bord | ✓ | ✓ | ✓ | ✓ |
| `CATALOG_MANAGE` catégories, caractéristiques, marques, bannières | ✓ | ✓ | | |
| `PRODUCT_MANAGE` produits | ✓ | ✓ | | |
| `STOCK_MANAGE` stock | ✓ | ✓ | ✓ | |
| `ORDER_MANAGE` commandes et paiements | ✓ | ✓ | | ✓ |
| `CUSTOMER_VIEW` consulter les clients | ✓ | ✓ | | ✓ |
| `CUSTOMER_MANAGE` activer / désactiver un client | ✓ | ✓ | | |
| `PROMOTION_MANAGE` promotions et codes promo | ✓ | ✓ | | |
| `REVIEW_MANAGE` modération des avis | ✓ | ✓ | | |
| `SETTINGS_MANAGE` livraison et paramètres | ✓ | ✓ | | |
| `STAFF_MANAGE` personnel et rôles | ✓ | | | |
| `AUDIT_VIEW` journal | ✓ | ✓ | | |

L'interface masque les menus sans permission, mais c'est le backend qui fait foi (403).

## Cache

Le catalogue public (accueil, arborescence, marques, fiches, zones, paramètres) est mis en cache dans Redis sous le
préfixe `nuali:`. Toute écriture d'administration qui le concerne (produit, stock, promotion, catégorie…) vide les
caches concernés : les changements sont visibles immédiatement.

## API

Documentation interactive : `/swagger-ui.html` (si `API_DOCS_ENABLED=true`). Regroupement :

| Préfixe | Accès | Contenu |
|---|---|---|
| `/api/auth` | public / connecté | connexion, inscription, vérification e-mail, renouvellement, déconnexion, profil, mot de passe |
| `/api/catalog` | public | accueil, catégories, marques, produits (filtres `category`, `brand`, `minPrice`, `maxPrice`, `inStock`, `promo`, `attr.<code>`, `q`, `sort`, `page`, `size`), facettes, suggestions, avis, zones, paramètres |
| `/api/cart/quote`, `/api/checkout`, `/api/orders/track/{code}` | public | devis du panier, commande, suivi |
| `/api/me` | client | commandes, annulation, panier sauvegardé, adresses, favoris, avis |
| `/api/admin` | personnel + permission | dashboard, audit, catégories, caractéristiques, marques, bannières, produits, stock, commandes, clients, promotions, coupons, avis, livraison, paramètres, personnel, rôles |

## Frontend

- `src/services` : client HTTP (renouvellement automatique du jeton sur 401, une seule requête à la fois), API typées.
- `src/store` (Zustand) : session, panier (persisté, fusionné avec le panier du compte), favoris, thème, paramètres.
- `src/pages` : `public/`, `auth/`, `account/`, `admin/` chargées à la demande ; `src/routes/guards.tsx` protège les
  espaces et `permissions.ts` reprend les permissions du backend pour l'affichage.
- Thème clair par défaut, thème sombre au choix (mémorisé), polices auto-hébergées, aucune ressource tierce.
