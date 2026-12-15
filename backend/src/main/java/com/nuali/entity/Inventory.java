package com.nuali.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Quantité disponible d'une variante. Modifiée uniquement sous verrou (voir InventoryRepository.lock). */
@Entity
@Table(name = "inventory")
@Getter
@Setter
@NoArgsConstructor
public class Inventory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "variant_id", nullable = false, unique = true)
    private ProductVariant variant;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Inventory(ProductVariant variant, int quantity) {
        this.variant = variant;
        this.quantity = quantity;
    }

    @PrePersist
    @PreUpdate
    void horodater() {
        updatedAt = Instant.now();
    }
}
