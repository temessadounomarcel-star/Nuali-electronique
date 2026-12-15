-- Pages de contenu du site (confidentialité, présentation, aide, magasins, contact), modifiables par le super administrateur.
-- Mise en forme du contenu : « ## Titre », « - élément de liste », ligne vide entre les paragraphes.

CREATE TABLE site_pages (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    slug        VARCHAR(60)  NOT NULL,
    title       VARCHAR(120) NOT NULL,
    content     MEDIUMTEXT   NOT NULL,
    position    INT          NOT NULL DEFAULT 0,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_site_pages PRIMARY KEY (id),
    CONSTRAINT uk_site_pages_slug UNIQUE (slug)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT INTO site_pages (slug, title, position, content) VALUES
('qui-sommes-nous', 'Qui sommes-nous ?', 1,
'NUALI ELECTRONIQUE est une boutique spécialisée dans la high-tech : ordinateurs, smartphones, audio, câbles et accessoires. Notre mission est simple : vous proposer des produits fiables, sélectionnés avec soin, au juste prix.

## Nos engagements

- Des produits authentiques, avec la garantie indiquée sur chaque fiche.
- Des prix clairs, sans frais cachés.
- Le paiement à la livraison : vous payez uniquement à réception de votre commande.
- Une équipe disponible pour vous conseiller avant et après votre achat.

## Notre histoire

Présentez ici l''histoire de la boutique, son équipe et ce qui la rend unique.'),

('aide', 'Aide', 2,
'Vous trouverez ici les réponses aux questions les plus fréquentes. Si vous ne trouvez pas la vôtre, contactez-nous : nous vous répondrons rapidement.

## Comment passer commande ?

Ajoutez les produits souhaités au panier, puis cliquez sur « Commander ». Renseignez votre adresse de livraison et validez : vous recevez aussitôt un numéro de suivi.

## Comment payer ?

Le paiement se fait à la livraison, en espèces, à la réception de votre colis.

## Quels sont les délais de livraison ?

Les délais et frais dépendent de votre zone de livraison ; ils sont indiqués au moment de la commande.

## Comment suivre ma commande ?

Rendez-vous sur la page « Suivre ma commande » avec le numéro reçu lors de la commande, ou consultez l''historique dans votre compte.

## Puis-je annuler ou modifier ma commande ?

Tant que votre commande n''a pas été expédiée, contactez-nous pour la modifier ou l''annuler.

## Que faire en cas de problème avec un produit ?

Contactez notre service client en indiquant votre numéro de commande. Les produits bénéficient de la garantie indiquée sur leur fiche.'),

('nos-magasins', 'Nos magasins', 3,
'Venez découvrir nos produits et profiter des conseils de notre équipe en magasin.

## Magasin principal

- Adresse : à compléter
- Téléphone : à compléter
- Horaires : à compléter

Ajoutez une section « ## Nom du magasin » pour chaque point de vente.'),

('contact', 'Contact', 4,
'Une question sur un produit, une commande ou une livraison ? Notre équipe est à votre écoute.

Pour un suivi plus rapide, indiquez votre numéro de commande dans votre message.'),

('politique-de-confidentialite', 'Politique de confidentialité', 5,
'NUALI ELECTRONIQUE accorde une grande importance à la protection de vos données personnelles. Cette page explique quelles informations nous collectons, pourquoi, et quels sont vos droits.

## Données collectées

- Identité et coordonnées : nom, prénom, adresse e-mail, téléphone.
- Adresses de livraison.
- Historique de vos commandes, favoris et avis.

## Utilisation de vos données

- Traiter, livrer et suivre vos commandes.
- Gérer votre compte client et vous assister.
- Vous envoyer les e-mails liés à votre compte et à vos commandes.

Vos données ne sont jamais vendues. Elles ne sont transmises qu''aux personnes chargées de la livraison de vos commandes, dans la limite nécessaire.

## Cookies et stockage local

Le site utilise uniquement les cookies et le stockage du navigateur nécessaires à son fonctionnement : maintien de votre session, contenu du panier, préférence de thème.

## Sécurité

Vos mots de passe sont chiffrés et l''accès aux données est réservé au personnel autorisé.

## Durée de conservation

Les données sont conservées le temps nécessaire à la gestion de votre compte et de vos commandes, et selon les obligations légales applicables.

## Vos droits

Vous pouvez demander l''accès, la rectification ou la suppression de vos données en nous contactant. Vous pouvez modifier vos informations à tout moment depuis votre compte.');
