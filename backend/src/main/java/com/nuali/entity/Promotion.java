package com.nuali.entity;

import com.nuali.enums.DiscountType;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Prix promotionnel sur une sélection de produits, du {@code startsAt} (inclus) au {@code endsAt} (exclu). */
@Entity
@Table(name = "promotions")
@Getter
@Setter
@NoArgsConstructor
public class Promotion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(length = 500)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private DiscountType type;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal value;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToMany
    @JoinTable(name = "promotion_products", joinColumns = @JoinColumn(name = "promotion_id"),
            inverseJoinColumns = @JoinColumn(name = "product_id"))
    private Set<Product> products = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void avantCreation() {
        createdAt = Instant.now();
    }

    public boolean enCours(Instant maintenant) {
        return active && !maintenant.isBefore(startsAt) && maintenant.isBefore(endsAt);
    }

    /** Prix après remise, arrondi au centime, jamais négatif. */
    public BigDecimal appliquer(BigDecimal prix) {
        BigDecimal r = type == DiscountType.PERCENT
                ? prix.multiply(BigDecimal.valueOf(100).subtract(value.min(BigDecimal.valueOf(100))))
                        .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
                : prix.subtract(value);
        return r.signum() < 0 ? BigDecimal.ZERO.setScale(2) : r.setScale(2, RoundingMode.HALF_UP);
    }
}
