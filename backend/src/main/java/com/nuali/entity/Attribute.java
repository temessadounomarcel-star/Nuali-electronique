package com.nuali.entity;

import com.nuali.enums.AttributeType;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Définition d'une caractéristique technique (RAM, autonomie…) ; les valeurs sont propres à chaque produit. */
@Entity
@Table(name = "attributes")
@Getter
@Setter
@NoArgsConstructor
public class Attribute {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60, unique = true)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private AttributeType type = AttributeType.TEXT;

    @Column(length = 20)
    private String unit;

    /** Choix possibles d'une liste, séparés par « | ». */
    @Column(length = 1000)
    private String options;

    /** Proposée comme filtre dans le catalogue. */
    @Column(nullable = false)
    private boolean filterable;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void avantCreation() {
        createdAt = Instant.now();
    }

    public List<String> optionsListe() {
        if (options == null || options.isBlank()) {
            return List.of();
        }
        return Arrays.stream(options.split("\\|")).map(String::strip).filter(s -> !s.isEmpty()).toList();
    }
}
