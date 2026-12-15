-- =====================================================================
-- NUALI ELECTRONIQUE — schéma initial (InnoDB, utf8mb4, clés étrangères explicites)
-- Conventions reprises de JDS : contraintes nommées (pk_, fk_, uk_, ck_, ix_), montants DECIMAL,
-- dates en UTC, aucun ddl-auto : Hibernate ne fait que valider ce schéma.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Comptes, rôles et permissions
-- ---------------------------------------------------------------------
CREATE TABLE roles (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    code         VARCHAR(40)  NOT NULL,
    name         VARCHAR(80)  NOT NULL,
    description  VARCHAR(255) NULL,
    staff        BOOLEAN      NOT NULL DEFAULT TRUE,
    system_role  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_roles PRIMARY KEY (id),
    CONSTRAINT uk_roles_code UNIQUE (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE permissions (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    code        VARCHAR(40)  NOT NULL,
    name        VARCHAR(120) NOT NULL,
    group_name  VARCHAR(60)  NOT NULL,
    CONSTRAINT pk_permissions PRIMARY KEY (id),
    CONSTRAINT uk_permissions_code UNIQUE (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE role_permissions (
    role_id        BIGINT NOT NULL,
    permission_id  BIGINT NOT NULL,
    CONSTRAINT pk_role_permissions PRIMARY KEY (role_id, permission_id),
    CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE users (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    email           VARCHAR(190) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    first_name      VARCHAR(80)  NOT NULL,
    last_name       VARCHAR(80)  NOT NULL,
    phone           VARCHAR(30)  NULL,
    role_id         BIGINT       NOT NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    email_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
    last_login_at   DATETIME     NULL,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_users_role ON users (role_id);
CREATE INDEX ix_users_created ON users (created_at);

-- ---------------------------------------------------------------------
-- Livraison et paramètres de la boutique
-- ---------------------------------------------------------------------
CREATE TABLE delivery_zones (
    id           BIGINT         NOT NULL AUTO_INCREMENT,
    name         VARCHAR(100)   NOT NULL,
    fee          DECIMAL(12, 2) NOT NULL DEFAULT 0,
    delay_label  VARCHAR(100)   NULL,
    position     INT            NOT NULL DEFAULT 0,
    active       BOOLEAN        NOT NULL DEFAULT TRUE,
    CONSTRAINT pk_delivery_zones PRIMARY KEY (id),
    CONSTRAINT uk_delivery_zones_name UNIQUE (name),
    CONSTRAINT ck_delivery_zones_fee CHECK (fee >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE settings (
    setting_key    VARCHAR(60)   NOT NULL,
    setting_value  VARCHAR(1000) NULL,
    updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_settings PRIMARY KEY (setting_key)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE addresses (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    user_id         BIGINT       NOT NULL,
    label           VARCHAR(60)  NOT NULL,
    recipient_name  VARCHAR(160) NOT NULL,
    phone           VARCHAR(30)  NOT NULL,
    line1           VARCHAR(255) NOT NULL,
    line2           VARCHAR(255) NULL,
    city            VARCHAR(100) NOT NULL,
    zone_id         BIGINT       NULL,
    is_default      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_addresses PRIMARY KEY (id),
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_addresses_zone FOREIGN KEY (zone_id) REFERENCES delivery_zones (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------
CREATE TABLE categories (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    parent_id    BIGINT        NULL,
    name         VARCHAR(100)  NOT NULL,
    slug         VARCHAR(120)  NOT NULL,
    description  VARCHAR(1000) NULL,
    image        VARCHAR(255)  NULL,
    icon         VARCHAR(40)   NULL,
    position     INT           NOT NULL DEFAULT 0,
    active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uk_categories_slug UNIQUE (slug),
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_categories_parent ON categories (parent_id, position);

CREATE TABLE brands (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    name         VARCHAR(100)  NOT NULL,
    slug         VARCHAR(120)  NOT NULL,
    description  VARCHAR(1000) NULL,
    logo         VARCHAR(255)  NULL,
    website      VARCHAR(255)  NULL,
    featured     BOOLEAN       NOT NULL DEFAULT FALSE,
    active       BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_brands PRIMARY KEY (id),
    CONSTRAINT uk_brands_name UNIQUE (name),
    CONSTRAINT uk_brands_slug UNIQUE (slug)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Caractéristiques techniques : définitions réutilisables, rattachées aux catégories (modèle par catégorie).
CREATE TABLE attributes (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    code        VARCHAR(60)   NOT NULL,
    name        VARCHAR(100)  NOT NULL,
    type        VARCHAR(10)   NOT NULL DEFAULT 'TEXT',
    unit        VARCHAR(20)   NULL,
    options     VARCHAR(1000) NULL,
    filterable  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_attributes PRIMARY KEY (id),
    CONSTRAINT uk_attributes_code UNIQUE (code),
    CONSTRAINT ck_attributes_type CHECK (type IN ('TEXT', 'NUMBER', 'BOOLEAN', 'SELECT'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE category_attributes (
    category_id   BIGINT  NOT NULL,
    attribute_id  BIGINT  NOT NULL,
    position      INT     NOT NULL DEFAULT 0,
    required      BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT pk_category_attributes PRIMARY KEY (category_id, attribute_id),
    CONSTRAINT fk_category_attributes_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE,
    CONSTRAINT fk_category_attributes_attribute FOREIGN KEY (attribute_id) REFERENCES attributes (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE products (
    id                   BIGINT         NOT NULL AUTO_INCREMENT,
    reference            VARCHAR(40)    NOT NULL,
    name                 VARCHAR(160)   NOT NULL,
    slug                 VARCHAR(190)   NOT NULL,
    short_description    VARCHAR(500)   NULL,
    description          TEXT           NULL,
    brand_id             BIGINT         NULL,
    category_id          BIGINT         NOT NULL,
    price                DECIMAL(12, 2) NOT NULL,
    warranty_months      INT            NOT NULL DEFAULT 0,
    low_stock_threshold  INT            NOT NULL DEFAULT 3,
    featured             BOOLEAN        NOT NULL DEFAULT FALSE,
    active               BOOLEAN        NOT NULL DEFAULT TRUE,
    sold_count           INT            NOT NULL DEFAULT 0,
    rating_avg           DECIMAL(3, 2)  NOT NULL DEFAULT 0,
    rating_count         INT            NOT NULL DEFAULT 0,
    created_at           DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT uk_products_reference UNIQUE (reference),
    CONSTRAINT uk_products_slug UNIQUE (slug),
    CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands (id),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id),
    CONSTRAINT ck_products_price CHECK (price >= 0),
    CONSTRAINT ck_products_warranty CHECK (warranty_months >= 0),
    CONSTRAINT ck_products_threshold CHECK (low_stock_threshold >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_products_category ON products (category_id);
CREATE INDEX ix_products_brand ON products (brand_id);
CREATE INDEX ix_products_active_created ON products (active, created_at);
CREATE INDEX ix_products_active_sold ON products (active, sold_count);
CREATE INDEX ix_products_active_featured ON products (active, featured);
CREATE INDEX ix_products_price ON products (price);

-- Catégories secondaires d'un produit (la catégorie principale est products.category_id).
CREATE TABLE product_categories (
    product_id   BIGINT NOT NULL,
    category_id  BIGINT NOT NULL,
    CONSTRAINT pk_product_categories PRIMARY KEY (product_id, category_id),
    CONSTRAINT fk_product_categories_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_product_categories_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_product_categories_category ON product_categories (category_id);

-- Variantes vendables (couleur, capacité…). Tout produit a au moins une variante (« Standard » si aucune option).
CREATE TABLE product_variants (
    id          BIGINT         NOT NULL AUTO_INCREMENT,
    product_id  BIGINT         NOT NULL,
    sku         VARCHAR(60)    NOT NULL,
    name        VARCHAR(120)   NOT NULL,
    price       DECIMAL(12, 2) NULL,
    position    INT            NOT NULL DEFAULT 0,
    active      BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_product_variants PRIMARY KEY (id),
    CONSTRAINT uk_product_variants_sku UNIQUE (sku),
    CONSTRAINT uk_product_variants_name UNIQUE (product_id, name),
    CONSTRAINT fk_product_variants_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT ck_product_variants_price CHECK (price IS NULL OR price >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE product_images (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    product_id  BIGINT       NOT NULL,
    file_name   VARCHAR(255) NOT NULL,
    alt         VARCHAR(160) NULL,
    position    INT          NOT NULL DEFAULT 0,
    CONSTRAINT pk_product_images PRIMARY KEY (id),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_product_images_product ON product_images (product_id, position);

CREATE TABLE attribute_values (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    product_id    BIGINT       NOT NULL,
    attribute_id  BIGINT       NOT NULL,
    value         VARCHAR(255) NOT NULL,
    CONSTRAINT pk_attribute_values PRIMARY KEY (id),
    CONSTRAINT uk_attribute_values UNIQUE (product_id, attribute_id),
    CONSTRAINT fk_attribute_values_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_attribute_values_attribute FOREIGN KEY (attribute_id) REFERENCES attributes (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_attribute_values_filter ON attribute_values (attribute_id, value);

-- ---------------------------------------------------------------------
-- Stock
-- ---------------------------------------------------------------------
CREATE TABLE inventory (
    id          BIGINT   NOT NULL AUTO_INCREMENT,
    variant_id  BIGINT   NOT NULL,
    quantity    INT      NOT NULL DEFAULT 0,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_inventory PRIMARY KEY (id),
    CONSTRAINT uk_inventory_variant UNIQUE (variant_id),
    CONSTRAINT fk_inventory_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
    CONSTRAINT ck_inventory_quantity CHECK (quantity >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Promotions et codes promo
-- ---------------------------------------------------------------------
CREATE TABLE promotions (
    id           BIGINT         NOT NULL AUTO_INCREMENT,
    name         VARCHAR(120)   NOT NULL,
    description  VARCHAR(500)   NULL,
    type         VARCHAR(10)    NOT NULL,
    value        DECIMAL(12, 2) NOT NULL,
    starts_at    DATETIME       NOT NULL,
    ends_at      DATETIME       NOT NULL,
    active       BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_promotions PRIMARY KEY (id),
    CONSTRAINT ck_promotions_type CHECK (type IN ('PERCENT', 'FIXED')),
    CONSTRAINT ck_promotions_value CHECK (value > 0),
    CONSTRAINT ck_promotions_dates CHECK (ends_at > starts_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_promotions_period ON promotions (active, starts_at, ends_at);

CREATE TABLE promotion_products (
    promotion_id  BIGINT NOT NULL,
    product_id    BIGINT NOT NULL,
    CONSTRAINT pk_promotion_products PRIMARY KEY (promotion_id, product_id),
    CONSTRAINT fk_promotion_products_promotion FOREIGN KEY (promotion_id) REFERENCES promotions (id) ON DELETE CASCADE,
    CONSTRAINT fk_promotion_products_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_promotion_products_product ON promotion_products (product_id);

CREATE TABLE coupons (
    id                    BIGINT         NOT NULL AUTO_INCREMENT,
    code                  VARCHAR(40)    NOT NULL,
    description           VARCHAR(255)   NULL,
    type                  VARCHAR(10)    NOT NULL,
    value                 DECIMAL(12, 2) NOT NULL,
    min_order_amount      DECIMAL(12, 2) NULL,
    max_discount          DECIMAL(12, 2) NULL,
    usage_limit           INT            NULL,
    usage_limit_per_user  INT            NULL,
    used_count            INT            NOT NULL DEFAULT 0,
    starts_at             DATETIME       NULL,
    ends_at               DATETIME       NULL,
    active                BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at            DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_coupons PRIMARY KEY (id),
    CONSTRAINT uk_coupons_code UNIQUE (code),
    CONSTRAINT ck_coupons_type CHECK (type IN ('PERCENT', 'FIXED')),
    CONSTRAINT ck_coupons_value CHECK (value > 0),
    CONSTRAINT ck_coupons_used CHECK (used_count >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Paniers (clients connectés ; les visiteurs gardent leur panier dans le navigateur)
-- ---------------------------------------------------------------------
CREATE TABLE carts (
    id          BIGINT   NOT NULL AUTO_INCREMENT,
    user_id     BIGINT   NOT NULL,
    updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_carts PRIMARY KEY (id),
    CONSTRAINT uk_carts_user UNIQUE (user_id),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE cart_items (
    id          BIGINT   NOT NULL AUTO_INCREMENT,
    cart_id     BIGINT   NOT NULL,
    variant_id  BIGINT   NOT NULL,
    quantity    INT      NOT NULL,
    added_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_cart_items PRIMARY KEY (id),
    CONSTRAINT uk_cart_items UNIQUE (cart_id, variant_id),
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts (id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
    CONSTRAINT ck_cart_items_quantity CHECK (quantity > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------
CREATE TABLE orders (
    id                  BIGINT         NOT NULL AUTO_INCREMENT,
    order_number        VARCHAR(30)    NOT NULL,
    tracking_code       VARCHAR(40)    NOT NULL,
    user_id             BIGINT         NULL,
    status              VARCHAR(20)    NOT NULL,
    first_name          VARCHAR(80)    NOT NULL,
    last_name           VARCHAR(80)    NOT NULL,
    email               VARCHAR(190)   NOT NULL,
    phone               VARCHAR(30)    NOT NULL,
    address_line1       VARCHAR(255)   NOT NULL,
    address_line2       VARCHAR(255)   NULL,
    city                VARCHAR(100)   NOT NULL,
    delivery_zone_id    BIGINT         NULL,
    delivery_zone_name  VARCHAR(100)   NOT NULL,
    notes               VARCHAR(1000)  NULL,
    subtotal            DECIMAL(12, 2) NOT NULL,
    coupon_id           BIGINT         NULL,
    coupon_code         VARCHAR(40)    NULL,
    discount_amount     DECIMAL(12, 2) NOT NULL DEFAULT 0,
    shipping_fee        DECIMAL(12, 2) NOT NULL DEFAULT 0,
    total               DECIMAL(12, 2) NOT NULL,
    cancel_reason       VARCHAR(500)   NULL,
    created_at          DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_orders PRIMARY KEY (id),
    CONSTRAINT uk_orders_number UNIQUE (order_number),
    CONSTRAINT uk_orders_tracking UNIQUE (tracking_code),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_zone FOREIGN KEY (delivery_zone_id) REFERENCES delivery_zones (id) ON DELETE SET NULL,
    CONSTRAINT fk_orders_coupon FOREIGN KEY (coupon_id) REFERENCES coupons (id) ON DELETE SET NULL,
    CONSTRAINT ck_orders_status CHECK (status IN ('PENDING', 'CONFIRMED', 'PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT ck_orders_amounts CHECK (subtotal >= 0 AND discount_amount >= 0 AND shipping_fee >= 0 AND total >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_orders_user ON orders (user_id, created_at);
CREATE INDEX ix_orders_status ON orders (status, created_at);
CREATE INDEX ix_orders_created ON orders (created_at);

CREATE TABLE order_items (
    id              BIGINT         NOT NULL AUTO_INCREMENT,
    order_id        BIGINT         NOT NULL,
    product_id      BIGINT         NULL,
    variant_id      BIGINT         NULL,
    product_name    VARCHAR(160)   NOT NULL,
    variant_name    VARCHAR(120)   NOT NULL,
    sku             VARCHAR(60)    NOT NULL,
    image           VARCHAR(255)   NULL,
    unit_price      DECIMAL(12, 2) NOT NULL,
    original_price  DECIMAL(12, 2) NOT NULL,
    quantity        INT            NOT NULL,
    line_total      DECIMAL(12, 2) NOT NULL,
    CONSTRAINT pk_order_items PRIMARY KEY (id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
    CONSTRAINT fk_order_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE SET NULL,
    CONSTRAINT ck_order_items_quantity CHECK (quantity > 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_order_items_product ON order_items (product_id);

CREATE TABLE order_status_history (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    order_id    BIGINT       NOT NULL,
    status      VARCHAR(20)  NOT NULL,
    note        VARCHAR(500) NULL,
    user_id     BIGINT       NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_order_status_history PRIMARY KEY (id),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_status_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_order_status_history_order ON order_status_history (order_id, created_at);

CREATE TABLE payments (
    id               BIGINT         NOT NULL AUTO_INCREMENT,
    order_id         BIGINT         NOT NULL,
    method           VARCHAR(30)    NOT NULL,
    status           VARCHAR(20)    NOT NULL,
    amount           DECIMAL(12, 2) NOT NULL,
    transaction_ref  VARCHAR(100)   NULL,
    paid_at          DATETIME       NULL,
    created_at       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_payments PRIMARY KEY (id),
    CONSTRAINT uk_payments_order UNIQUE (order_id),
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT ck_payments_status CHECK (status IN ('PENDING', 'PAID', 'REFUNDED', 'CANCELLED'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Mouvements de stock : historique complet (entrées, sorties, ajustements, ventes, retours).
CREATE TABLE stock_movements (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    variant_id       BIGINT       NOT NULL,
    type             VARCHAR(20)  NOT NULL,
    quantity         INT          NOT NULL,
    quantity_before  INT          NOT NULL,
    quantity_after   INT          NOT NULL,
    reason           VARCHAR(255) NULL,
    order_id         BIGINT       NULL,
    user_id          BIGINT       NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_stock_movements PRIMARY KEY (id),
    CONSTRAINT fk_stock_movements_variant FOREIGN KEY (variant_id) REFERENCES product_variants (id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_movements_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE SET NULL,
    CONSTRAINT fk_stock_movements_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT ck_stock_movements_type CHECK (type IN ('IN', 'OUT', 'ADJUSTMENT', 'SALE', 'RETURN')),
    CONSTRAINT ck_stock_movements_after CHECK (quantity_after >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_stock_movements_variant ON stock_movements (variant_id, created_at);
CREATE INDEX ix_stock_movements_created ON stock_movements (created_at);

-- ---------------------------------------------------------------------
-- Avis, favoris, bannières, journal d'audit
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    id                 BIGINT        NOT NULL AUTO_INCREMENT,
    product_id         BIGINT        NOT NULL,
    user_id            BIGINT        NOT NULL,
    rating             INT           NOT NULL,
    title              VARCHAR(120)  NULL,
    comment            VARCHAR(2000) NULL,
    verified_purchase  BOOLEAN       NOT NULL DEFAULT FALSE,
    status             VARCHAR(20)   NOT NULL DEFAULT 'PUBLISHED',
    created_at         DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_reviews PRIMARY KEY (id),
    CONSTRAINT uk_reviews_product_user UNIQUE (product_id, user_id),
    CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT ck_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT ck_reviews_status CHECK (status IN ('PUBLISHED', 'HIDDEN'))
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_reviews_product ON reviews (product_id, status, created_at);

CREATE TABLE favorites (
    user_id     BIGINT   NOT NULL,
    product_id  BIGINT   NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_favorites PRIMARY KEY (user_id, product_id),
    CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_favorites_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE banners (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    title       VARCHAR(120) NOT NULL,
    subtitle    VARCHAR(255) NULL,
    image       VARCHAR(255) NULL,
    link_url    VARCHAR(255) NULL,
    link_label  VARCHAR(60)  NULL,
    position    INT          NOT NULL DEFAULT 0,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_banners PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    user_id      BIGINT        NULL,
    user_email   VARCHAR(190)  NULL,
    action       VARCHAR(60)   NOT NULL,
    entity_type  VARCHAR(40)   NULL,
    entity_id    VARCHAR(40)   NULL,
    details      VARCHAR(2000) NULL,
    ip           VARCHAR(64)   NULL,
    created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_audit_logs PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_audit_logs_created ON audit_logs (created_at);
CREATE INDEX ix_audit_logs_entity ON audit_logs (entity_type, entity_id);
