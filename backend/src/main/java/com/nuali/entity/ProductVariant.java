package com.nuali.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Déclinaison vendable d'un produit (couleur, capacité…), avec son propre stock. */
@Entity
@Table(name = "product_variants")
@Getter
@Setter
@NoArgsConstructor
public class ProductVariant {
    public static final String STANDARD = "Standard";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, length = 60, unique = true)
    private String sku;

    @Column(nullable = false, length = 120)
    private String name;

    /** Prix propre à la variante ; null : prix de base du produit. */
    @Column(precision = 12, scale = 2)
    private BigDecimal price;

    /** Photo propre à la variante (dossier des produits) ; null : photos du produit. */
    @Column(length = 255)
    private String image;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private boolean active = true;

    @OneToOne(mappedBy = "variant", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private Inventory inventory;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void avantCreation() {
        createdAt = Instant.now();
    }

    public BigDecimal prixEffectif() {
        return price != null ? price : product.getPrice();
    }

    /** Image à afficher pour cette variante (panier, commande, stock) : la sienne, sinon celle du produit. */
    public String imageAffichee() {
        return image != null ? image : product.imagePrincipale();
    }

    public int quantite() {
        return inventory == null ? 0 : inventory.getQuantity();
    }
}
