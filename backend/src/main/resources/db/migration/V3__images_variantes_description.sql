-- Image propre à chaque variante (couleur, finition…) et images illustrant la description du produit.

ALTER TABLE product_variants ADD COLUMN image VARCHAR(255) NULL AFTER price;

CREATE TABLE product_description_images (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    product_id  BIGINT       NOT NULL,
    file_name   VARCHAR(255) NOT NULL,
    alt         VARCHAR(160) NULL,
    position    INT          NOT NULL DEFAULT 0,
    CONSTRAINT pk_product_description_images PRIMARY KEY (id),
    CONSTRAINT fk_product_description_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE INDEX ix_product_description_images_product ON product_description_images (product_id, position);
