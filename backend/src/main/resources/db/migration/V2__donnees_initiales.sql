-- =====================================================================
-- Données initiales : rôles, permissions, arbre des catégories, caractéristiques par catégorie,
-- zones de livraison et paramètres. Tout reste modifiable depuis l'administration.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------
INSERT INTO permissions (code, name, group_name) VALUES
  ('DASHBOARD_VIEW',    'Consulter le tableau de bord',                         'Général'),
  ('CATALOG_MANAGE',    'Gérer catégories, marques, caractéristiques, bannières', 'Catalogue'),
  ('PRODUCT_MANAGE',    'Gérer les produits (fiches, photos, prix, variantes)',  'Catalogue'),
  ('STOCK_MANAGE',      'Gérer les stocks (entrées, sorties, ajustements)',      'Stock'),
  ('ORDER_MANAGE',      'Gérer les commandes et les paiements',                  'Ventes'),
  ('CUSTOMER_VIEW',     'Consulter les clients',                                 'Clients'),
  ('CUSTOMER_MANAGE',   'Activer / désactiver les comptes clients',              'Clients'),
  ('PROMOTION_MANAGE',  'Gérer promotions et codes promo',                       'Ventes'),
  ('REVIEW_MANAGE',     'Modérer les avis clients',                              'Clients'),
  ('SETTINGS_MANAGE',   'Gérer la livraison et les paramètres de la boutique',   'Paramètres'),
  ('STAFF_MANAGE',      'Gérer les administrateurs, rôles et permissions',       'Paramètres'),
  ('AUDIT_VIEW',        'Consulter le journal des opérations',                   'Paramètres');

-- ---------------------------------------------------------------------
-- Rôles (les rôles système ne peuvent pas être supprimés)
-- ---------------------------------------------------------------------
INSERT INTO roles (code, name, description, staff, system_role) VALUES
  ('SUPER_ADMIN',   'Super administrateur',      'Tous les droits, y compris la gestion du personnel et des rôles.', TRUE,  TRUE),
  ('ADMIN',         'Administrateur',            'Gestion complète de la boutique, sans la gestion du personnel.',  TRUE,  TRUE),
  ('STOCK_MANAGER', 'Gestionnaire de stock',     'Entrées, sorties et alertes de stock.',                           TRUE,  TRUE),
  ('ORDER_MANAGER', 'Gestionnaire des commandes', 'Traitement des commandes, paiements et suivi des clients.',       TRUE,  TRUE),
  ('CUSTOMER',      'Client',                    'Compte client de la boutique.',                                   FALSE, TRUE);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.code = 'SUPER_ADMIN';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'ADMIN' AND p.code NOT IN ('STAFF_MANAGE');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'STOCK_MANAGER' AND p.code IN ('DASHBOARD_VIEW', 'STOCK_MANAGE');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.code = 'ORDER_MANAGER' AND p.code IN ('DASHBOARD_VIEW', 'ORDER_MANAGE', 'CUSTOMER_VIEW');

-- ---------------------------------------------------------------------
-- Catégories principales
-- ---------------------------------------------------------------------
INSERT INTO categories (name, slug, description, icon, position) VALUES
  ('Informatique', 'informatique', 'Ordinateurs, écrans, périphériques et composants.', 'monitor', 1),
  ('Téléphones et tablettes', 'telephones-tablettes', 'Smartphones de toutes marques, tablettes et accessoires.', 'smartphone', 2),
  ('Audio', 'audio', 'Écouteurs, casques et enceintes.', 'headphones', 3),
  ('Câbles et connectiques', 'cables-connectiques', 'Câbles, adaptateurs, chargeurs et multiprises.', 'cable', 4),
  ('Autres appareils électroniques', 'autres-appareils', 'Montres connectées, photo, réseau, powerbanks et gadgets.', 'watch', 5);

-- Sous-catégories : (nom, slug, icône, position) par catégorie parente
INSERT INTO categories (parent_id, name, slug, icon, position)
SELECT p.id, s.name, s.slug, s.icon, s.position FROM categories p
JOIN (
  SELECT 'informatique' parent, 'PC de bureau' name, 'pc-de-bureau' slug, 'pc-case' icon, 1 position UNION ALL
  SELECT 'informatique', 'PC portables', 'pc-portables', 'laptop', 2 UNION ALL
  SELECT 'informatique', 'Ordinateurs gaming', 'ordinateurs-gaming', 'gamepad', 3 UNION ALL
  SELECT 'informatique', 'Écrans', 'ecrans', 'monitor', 4 UNION ALL
  SELECT 'informatique', 'Claviers', 'claviers', 'keyboard', 5 UNION ALL
  SELECT 'informatique', 'Souris', 'souris', 'mouse', 6 UNION ALL
  SELECT 'informatique', 'Imprimantes', 'imprimantes', 'printer', 7 UNION ALL
  SELECT 'informatique', 'Composants informatiques', 'composants', 'cpu', 8 UNION ALL
  SELECT 'informatique', 'Disques durs et SSD', 'disques-ssd', 'hard-drive', 9 UNION ALL
  SELECT 'informatique', 'RAM', 'ram', 'memory', 10 UNION ALL
  SELECT 'informatique', 'Cartes graphiques', 'cartes-graphiques', 'gpu', 11 UNION ALL
  SELECT 'informatique', 'Accessoires informatiques', 'accessoires-informatiques', 'usb', 12 UNION ALL
  SELECT 'telephones-tablettes', 'Smartphones Apple', 'smartphones-apple', 'smartphone', 1 UNION ALL
  SELECT 'telephones-tablettes', 'Samsung', 'smartphones-samsung', 'smartphone', 2 UNION ALL
  SELECT 'telephones-tablettes', 'Xiaomi', 'smartphones-xiaomi', 'smartphone', 3 UNION ALL
  SELECT 'telephones-tablettes', 'Redmi', 'smartphones-redmi', 'smartphone', 4 UNION ALL
  SELECT 'telephones-tablettes', 'Tecno', 'smartphones-tecno', 'smartphone', 5 UNION ALL
  SELECT 'telephones-tablettes', 'Infinix', 'smartphones-infinix', 'smartphone', 6 UNION ALL
  SELECT 'telephones-tablettes', 'Oppo', 'smartphones-oppo', 'smartphone', 7 UNION ALL
  SELECT 'telephones-tablettes', 'Huawei', 'smartphones-huawei', 'smartphone', 8 UNION ALL
  SELECT 'telephones-tablettes', 'Autres marques', 'smartphones-autres', 'smartphone', 9 UNION ALL
  SELECT 'telephones-tablettes', 'Tablettes', 'tablettes', 'tablet', 10 UNION ALL
  SELECT 'telephones-tablettes', 'Accessoires téléphoniques', 'accessoires-telephones', 'battery-charging', 11 UNION ALL
  SELECT 'audio', 'Écouteurs filaires', 'ecouteurs-filaires', 'headphones', 1 UNION ALL
  SELECT 'audio', 'Écouteurs Bluetooth', 'ecouteurs-bluetooth', 'bluetooth', 2 UNION ALL
  SELECT 'audio', 'AirPods et équivalents', 'airpods-equivalents', 'earbuds', 3 UNION ALL
  SELECT 'audio', 'Casques audio', 'casques-audio', 'headphones', 4 UNION ALL
  SELECT 'audio', 'Casques gaming', 'casques-gaming', 'headset', 5 UNION ALL
  SELECT 'audio', 'Enceintes Bluetooth', 'enceintes-bluetooth', 'speaker', 6 UNION ALL
  SELECT 'audio', 'Haut-parleurs', 'haut-parleurs', 'volume', 7 UNION ALL
  SELECT 'cables-connectiques', 'Câbles USB', 'cables-usb', 'usb', 1 UNION ALL
  SELECT 'cables-connectiques', 'USB-C', 'usb-c', 'cable', 2 UNION ALL
  SELECT 'cables-connectiques', 'Lightning', 'lightning', 'zap', 3 UNION ALL
  SELECT 'cables-connectiques', 'HDMI', 'hdmi', 'tv', 4 UNION ALL
  SELECT 'cables-connectiques', 'VGA', 'vga', 'monitor', 5 UNION ALL
  SELECT 'cables-connectiques', 'Ethernet', 'ethernet', 'network', 6 UNION ALL
  SELECT 'cables-connectiques', 'Adaptateurs', 'adaptateurs', 'plug', 7 UNION ALL
  SELECT 'cables-connectiques', 'Chargeurs', 'chargeurs', 'battery-charging', 8 UNION ALL
  SELECT 'cables-connectiques', 'Multiprises', 'multiprises', 'plug', 9 UNION ALL
  SELECT 'cables-connectiques', 'Convertisseurs', 'convertisseurs', 'repeat', 10 UNION ALL
  SELECT 'autres-appareils', 'Montres connectées', 'montres-connectees', 'watch', 1 UNION ALL
  SELECT 'autres-appareils', 'Caméras', 'cameras', 'video', 2 UNION ALL
  SELECT 'autres-appareils', 'Appareils photo', 'appareils-photo', 'camera', 3 UNION ALL
  SELECT 'autres-appareils', 'Routeurs Wi-Fi', 'routeurs-wifi', 'wifi', 4 UNION ALL
  SELECT 'autres-appareils', 'Clés USB', 'cles-usb', 'usb', 5 UNION ALL
  SELECT 'autres-appareils', 'Powerbanks', 'powerbanks', 'battery', 6 UNION ALL
  SELECT 'autres-appareils', 'Projecteurs', 'projecteurs', 'projector', 7 UNION ALL
  SELECT 'autres-appareils', 'Équipements réseau', 'equipements-reseau', 'network', 8 UNION ALL
  SELECT 'autres-appareils', 'Objets connectés', 'objets-connectes', 'radio', 9 UNION ALL
  SELECT 'autres-appareils', 'Autres gadgets électroniques', 'gadgets', 'sparkles', 10
) s ON s.parent = p.slug;

-- ---------------------------------------------------------------------
-- Caractéristiques techniques (options des listes séparées par « | »)
-- ---------------------------------------------------------------------
INSERT INTO attributes (code, name, type, unit, options, filterable) VALUES
  ('processeur',        'Processeur',              'TEXT',    NULL,     NULL, FALSE),
  ('ram',               'Mémoire vive (RAM)',      'SELECT',  NULL,     '2 Go|3 Go|4 Go|6 Go|8 Go|12 Go|16 Go|24 Go|32 Go|64 Go', TRUE),
  ('stockage',          'Stockage',                'SELECT',  NULL,     '16 Go|32 Go|64 Go|128 Go|256 Go|512 Go|1 To|2 To|4 To', TRUE),
  ('type_stockage',     'Type de stockage',        'SELECT',  NULL,     'SSD|HDD|SSD + HDD|eMMC', TRUE),
  ('carte_graphique',   'Carte graphique',         'TEXT',    NULL,     NULL, FALSE),
  ('taille_ecran',      'Taille d''écran',         'NUMBER',  'pouces', NULL, FALSE),
  ('systeme',           'Système d''exploitation', 'SELECT',  NULL,     'Windows 11|Windows 10|macOS|Linux|ChromeOS|Android|iOS|iPadOS|HarmonyOS|Sans système', TRUE),
  ('modele',            'Modèle',                  'TEXT',    NULL,     NULL, FALSE),
  ('appareil_photo',    'Appareil photo',          'TEXT',    NULL,     NULL, FALSE),
  ('batterie',          'Batterie',                'NUMBER',  'mAh',    NULL, FALSE),
  ('connectivite',      'Connectivité',            'SELECT',  NULL,     '4G|5G|Wi-Fi|Wi-Fi + Cellular', TRUE),
  ('double_sim',        'Double SIM',              'BOOLEAN', NULL,     NULL, FALSE),
  ('type_connexion',    'Type de connexion',       'SELECT',  NULL,     'Filaire|Bluetooth|Sans fil 2,4 GHz|Filaire + Bluetooth', TRUE),
  ('bluetooth',         'Version Bluetooth',       'TEXT',    NULL,     NULL, FALSE),
  ('autonomie',         'Autonomie',               'NUMBER',  'h',      NULL, FALSE),
  ('reduction_bruit',   'Réduction de bruit',      'BOOLEAN', NULL,     NULL, TRUE),
  ('microphone',        'Microphone intégré',      'BOOLEAN', NULL,     NULL, FALSE),
  ('puissance',         'Puissance',               'NUMBER',  'W',      NULL, FALSE),
  ('connecteurs',       'Connecteurs',             'TEXT',    NULL,     NULL, FALSE),
  ('longueur',          'Longueur',                'NUMBER',  'm',      NULL, FALSE),
  ('puissance_charge',  'Puissance de charge',     'NUMBER',  'W',      NULL, FALSE),
  ('resolution',        'Résolution',              'SELECT',  NULL,     'HD|Full HD|2K (QHD)|4K (UHD)|5K|8K', TRUE),
  ('frequence',         'Fréquence de rafraîchissement', 'NUMBER', 'Hz', NULL, FALSE),
  ('type_dalle',        'Type de dalle',           'SELECT',  NULL,     'IPS|VA|TN|OLED|Mini-LED', TRUE),
  ('capacite',          'Capacité',                'SELECT',  NULL,     '8 Go|16 Go|32 Go|64 Go|128 Go|256 Go|512 Go|1 To|2 To|4 To|8 To', TRUE),
  ('interface',         'Interface',               'SELECT',  NULL,     'SATA|NVMe PCIe 3.0|NVMe PCIe 4.0|NVMe PCIe 5.0|USB 3.2|USB-C', TRUE),
  ('type_memoire',      'Type de mémoire',         'SELECT',  NULL,     'DDR3|DDR4|DDR5|LPDDR5', TRUE),
  ('frequence_memoire', 'Fréquence mémoire',       'NUMBER',  'MHz',    NULL, FALSE),
  ('memoire_video',     'Mémoire vidéo',           'SELECT',  NULL,     '2 Go|4 Go|6 Go|8 Go|12 Go|16 Go|24 Go', TRUE),
  ('type_impression',   'Type d''impression',      'SELECT',  NULL,     'Jet d''encre|Laser|Thermique', TRUE),
  ('fonctions',         'Fonctions',               'TEXT',    NULL,     NULL, FALSE),
  ('compatibilite',     'Compatibilité',           'TEXT',    NULL,     NULL, FALSE),
  ('etancheite',        'Étanchéité',              'TEXT',    NULL,     NULL, FALSE),
  ('capacite_batterie', 'Capacité de la batterie', 'NUMBER',  'mAh',    NULL, FALSE),
  ('norme_wifi',        'Norme Wi-Fi',             'SELECT',  NULL,     'Wi-Fi 5|Wi-Fi 6|Wi-Fi 6E|Wi-Fi 7', TRUE),
  ('debit',             'Débit maximal',           'TEXT',    NULL,     NULL, FALSE),
  ('resolution_photo',  'Résolution photo',        'NUMBER',  'Mpx',    NULL, FALSE),
  ('resolution_video',  'Résolution vidéo',        'SELECT',  NULL,     '720p|1080p|2K|4K|8K', TRUE),
  ('luminosite',        'Luminosité',              'NUMBER',  'lumens', NULL, FALSE),
  ('ports',             'Nombre de ports',         'NUMBER',  NULL,     NULL, FALSE),
  ('switch_clavier',    'Type de touches',         'SELECT',  NULL,     'Membrane|Mécanique|Optique|Ciseaux', TRUE),
  ('dpi',               'Résolution du capteur',   'NUMBER',  'DPI',    NULL, FALSE);

-- Modèle de caractéristiques par catégorie : (slug catégorie, code caractéristique, position)
INSERT INTO category_attributes (category_id, attribute_id, position, required)
SELECT c.id, a.id, m.position, FALSE FROM (
  SELECT 'pc-de-bureau' cat, 'processeur' attr, 1 position UNION ALL
  SELECT 'pc-de-bureau', 'ram', 2 UNION ALL SELECT 'pc-de-bureau', 'stockage', 3 UNION ALL
  SELECT 'pc-de-bureau', 'type_stockage', 4 UNION ALL SELECT 'pc-de-bureau', 'carte_graphique', 5 UNION ALL
  SELECT 'pc-de-bureau', 'systeme', 6 UNION ALL
  SELECT 'pc-portables', 'processeur', 1 UNION ALL SELECT 'pc-portables', 'ram', 2 UNION ALL
  SELECT 'pc-portables', 'stockage', 3 UNION ALL SELECT 'pc-portables', 'type_stockage', 4 UNION ALL
  SELECT 'pc-portables', 'carte_graphique', 5 UNION ALL SELECT 'pc-portables', 'taille_ecran', 6 UNION ALL
  SELECT 'pc-portables', 'systeme', 7 UNION ALL SELECT 'pc-portables', 'autonomie', 8 UNION ALL
  SELECT 'ordinateurs-gaming', 'processeur', 1 UNION ALL SELECT 'ordinateurs-gaming', 'ram', 2 UNION ALL
  SELECT 'ordinateurs-gaming', 'stockage', 3 UNION ALL SELECT 'ordinateurs-gaming', 'carte_graphique', 4 UNION ALL
  SELECT 'ordinateurs-gaming', 'memoire_video', 5 UNION ALL SELECT 'ordinateurs-gaming', 'taille_ecran', 6 UNION ALL
  SELECT 'ordinateurs-gaming', 'frequence', 7 UNION ALL SELECT 'ordinateurs-gaming', 'systeme', 8 UNION ALL
  SELECT 'ecrans', 'taille_ecran', 1 UNION ALL SELECT 'ecrans', 'resolution', 2 UNION ALL
  SELECT 'ecrans', 'frequence', 3 UNION ALL SELECT 'ecrans', 'type_dalle', 4 UNION ALL SELECT 'ecrans', 'connecteurs', 5 UNION ALL
  SELECT 'claviers', 'type_connexion', 1 UNION ALL SELECT 'claviers', 'switch_clavier', 2 UNION ALL SELECT 'claviers', 'compatibilite', 3 UNION ALL
  SELECT 'souris', 'type_connexion', 1 UNION ALL SELECT 'souris', 'dpi', 2 UNION ALL SELECT 'souris', 'autonomie', 3 UNION ALL
  SELECT 'imprimantes', 'type_impression', 1 UNION ALL SELECT 'imprimantes', 'fonctions', 2 UNION ALL SELECT 'imprimantes', 'connecteurs', 3 UNION ALL
  SELECT 'composants', 'compatibilite', 1 UNION ALL SELECT 'composants', 'interface', 2 UNION ALL
  SELECT 'disques-ssd', 'capacite', 1 UNION ALL SELECT 'disques-ssd', 'type_stockage', 2 UNION ALL SELECT 'disques-ssd', 'interface', 3 UNION ALL
  SELECT 'ram', 'capacite', 1 UNION ALL SELECT 'ram', 'type_memoire', 2 UNION ALL SELECT 'ram', 'frequence_memoire', 3 UNION ALL
  SELECT 'cartes-graphiques', 'memoire_video', 1 UNION ALL SELECT 'cartes-graphiques', 'interface', 2 UNION ALL SELECT 'cartes-graphiques', 'connecteurs', 3 UNION ALL
  SELECT 'accessoires-informatiques', 'compatibilite', 1 UNION ALL SELECT 'accessoires-informatiques', 'connecteurs', 2 UNION ALL
  SELECT 'tablettes', 'modele', 1 UNION ALL SELECT 'tablettes', 'ram', 2 UNION ALL SELECT 'tablettes', 'stockage', 3 UNION ALL
  SELECT 'tablettes', 'taille_ecran', 4 UNION ALL SELECT 'tablettes', 'batterie', 5 UNION ALL
  SELECT 'tablettes', 'connectivite', 6 UNION ALL SELECT 'tablettes', 'systeme', 7 UNION ALL
  SELECT 'accessoires-telephones', 'compatibilite', 1 UNION ALL SELECT 'accessoires-telephones', 'connecteurs', 2 UNION ALL
  SELECT 'ecouteurs-filaires', 'connecteurs', 1 UNION ALL SELECT 'ecouteurs-filaires', 'microphone', 2 UNION ALL SELECT 'ecouteurs-filaires', 'longueur', 3 UNION ALL
  SELECT 'ecouteurs-bluetooth', 'type_connexion', 1 UNION ALL SELECT 'ecouteurs-bluetooth', 'bluetooth', 2 UNION ALL
  SELECT 'ecouteurs-bluetooth', 'autonomie', 3 UNION ALL SELECT 'ecouteurs-bluetooth', 'reduction_bruit', 4 UNION ALL
  SELECT 'ecouteurs-bluetooth', 'microphone', 5 UNION ALL
  SELECT 'airpods-equivalents', 'type_connexion', 1 UNION ALL SELECT 'airpods-equivalents', 'bluetooth', 2 UNION ALL
  SELECT 'airpods-equivalents', 'autonomie', 3 UNION ALL SELECT 'airpods-equivalents', 'reduction_bruit', 4 UNION ALL
  SELECT 'airpods-equivalents', 'microphone', 5 UNION ALL SELECT 'airpods-equivalents', 'compatibilite', 6 UNION ALL
  SELECT 'casques-audio', 'type_connexion', 1 UNION ALL SELECT 'casques-audio', 'bluetooth', 2 UNION ALL
  SELECT 'casques-audio', 'autonomie', 3 UNION ALL SELECT 'casques-audio', 'reduction_bruit', 4 UNION ALL
  SELECT 'casques-audio', 'microphone', 5 UNION ALL
  SELECT 'casques-gaming', 'type_connexion', 1 UNION ALL SELECT 'casques-gaming', 'microphone', 2 UNION ALL
  SELECT 'casques-gaming', 'compatibilite', 3 UNION ALL SELECT 'casques-gaming', 'reduction_bruit', 4 UNION ALL
  SELECT 'enceintes-bluetooth', 'puissance', 1 UNION ALL SELECT 'enceintes-bluetooth', 'bluetooth', 2 UNION ALL
  SELECT 'enceintes-bluetooth', 'autonomie', 3 UNION ALL SELECT 'enceintes-bluetooth', 'etancheite', 4 UNION ALL
  SELECT 'haut-parleurs', 'puissance', 1 UNION ALL SELECT 'haut-parleurs', 'type_connexion', 2 UNION ALL SELECT 'haut-parleurs', 'connecteurs', 3 UNION ALL
  SELECT 'cables-usb', 'connecteurs', 1 UNION ALL SELECT 'cables-usb', 'longueur', 2 UNION ALL SELECT 'cables-usb', 'puissance_charge', 3 UNION ALL
  SELECT 'usb-c', 'connecteurs', 1 UNION ALL SELECT 'usb-c', 'longueur', 2 UNION ALL SELECT 'usb-c', 'puissance_charge', 3 UNION ALL
  SELECT 'lightning', 'connecteurs', 1 UNION ALL SELECT 'lightning', 'longueur', 2 UNION ALL SELECT 'lightning', 'puissance_charge', 3 UNION ALL
  SELECT 'hdmi', 'connecteurs', 1 UNION ALL SELECT 'hdmi', 'longueur', 2 UNION ALL SELECT 'hdmi', 'resolution', 3 UNION ALL
  SELECT 'vga', 'connecteurs', 1 UNION ALL SELECT 'vga', 'longueur', 2 UNION ALL
  SELECT 'ethernet', 'connecteurs', 1 UNION ALL SELECT 'ethernet', 'longueur', 2 UNION ALL SELECT 'ethernet', 'debit', 3 UNION ALL
  SELECT 'adaptateurs', 'connecteurs', 1 UNION ALL SELECT 'adaptateurs', 'compatibilite', 2 UNION ALL
  SELECT 'chargeurs', 'puissance_charge', 1 UNION ALL SELECT 'chargeurs', 'connecteurs', 2 UNION ALL SELECT 'chargeurs', 'compatibilite', 3 UNION ALL
  SELECT 'multiprises', 'ports', 1 UNION ALL SELECT 'multiprises', 'longueur', 2 UNION ALL SELECT 'multiprises', 'puissance', 3 UNION ALL
  SELECT 'convertisseurs', 'connecteurs', 1 UNION ALL SELECT 'convertisseurs', 'resolution', 2 UNION ALL
  SELECT 'montres-connectees', 'compatibilite', 1 UNION ALL SELECT 'montres-connectees', 'autonomie', 2 UNION ALL
  SELECT 'montres-connectees', 'etancheite', 3 UNION ALL SELECT 'montres-connectees', 'taille_ecran', 4 UNION ALL
  SELECT 'cameras', 'resolution_video', 1 UNION ALL SELECT 'cameras', 'connectivite', 2 UNION ALL SELECT 'cameras', 'stockage', 3 UNION ALL
  SELECT 'appareils-photo', 'resolution_photo', 1 UNION ALL SELECT 'appareils-photo', 'resolution_video', 2 UNION ALL
  SELECT 'appareils-photo', 'taille_ecran', 3 UNION ALL
  SELECT 'routeurs-wifi', 'norme_wifi', 1 UNION ALL SELECT 'routeurs-wifi', 'debit', 2 UNION ALL SELECT 'routeurs-wifi', 'ports', 3 UNION ALL
  SELECT 'cles-usb', 'capacite', 1 UNION ALL SELECT 'cles-usb', 'interface', 2 UNION ALL
  SELECT 'powerbanks', 'capacite_batterie', 1 UNION ALL SELECT 'powerbanks', 'puissance_charge', 2 UNION ALL SELECT 'powerbanks', 'connecteurs', 3 UNION ALL
  SELECT 'projecteurs', 'luminosite', 1 UNION ALL SELECT 'projecteurs', 'resolution', 2 UNION ALL SELECT 'projecteurs', 'connecteurs', 3 UNION ALL
  SELECT 'equipements-reseau', 'ports', 1 UNION ALL SELECT 'equipements-reseau', 'debit', 2 UNION ALL SELECT 'equipements-reseau', 'norme_wifi', 3 UNION ALL
  SELECT 'objets-connectes', 'compatibilite', 1 UNION ALL SELECT 'objets-connectes', 'connectivite', 2 UNION ALL
  SELECT 'gadgets', 'compatibilite', 1
) m
JOIN categories c ON c.slug = m.cat
JOIN attributes a ON a.code = m.attr;

-- Smartphones : même modèle pour toutes les sous-catégories de marque
INSERT INTO category_attributes (category_id, attribute_id, position, required)
SELECT c.id, a.id, m.position, FALSE
FROM categories c
JOIN (
  SELECT 'modele' attr, 1 position UNION ALL SELECT 'ram', 2 UNION ALL SELECT 'stockage', 3 UNION ALL
  SELECT 'taille_ecran', 4 UNION ALL SELECT 'appareil_photo', 5 UNION ALL SELECT 'batterie', 6 UNION ALL
  SELECT 'connectivite', 7 UNION ALL SELECT 'double_sim', 8 UNION ALL SELECT 'systeme', 9
) m
JOIN attributes a ON a.code = m.attr
WHERE c.slug LIKE 'smartphones-%';

-- ---------------------------------------------------------------------
-- Livraison et paramètres (à adapter dans Administration > Paramètres)
-- ---------------------------------------------------------------------
INSERT INTO delivery_zones (name, fee, delay_label, position) VALUES
  ('Retrait en boutique', 0.00, 'Disponible sous 24 h', 1),
  ('Livraison en ville', 30.00, '24 à 48 h', 2),
  ('Livraison hors ville', 60.00, '2 à 5 jours', 3);

INSERT INTO settings (setting_key, setting_value) VALUES
  ('store_name', 'NUALI ELECTRONIQUE'),
  ('currency', 'DH'),
  ('free_shipping_threshold', '2000'),
  ('max_quantity_per_item', '10'),
  ('contact_email', ''),
  ('contact_phone', ''),
  ('contact_address', ''),
  ('opening_hours', 'Lundi au samedi, 9 h – 19 h'),
  ('announcement', 'Livraison offerte dès 2 000 DH d''achat · Paiement à la livraison · Garantie sur tous nos produits');
