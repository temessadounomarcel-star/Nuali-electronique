package com.nuali.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import lombok.*;

/** Caractéristique proposée pour les produits d'une catégorie (et de ses sous-catégories). */
@Entity
@Table(name = "category_attributes")
@Getter
@Setter
@NoArgsConstructor
public class CategoryAttribute {
    @EmbeddedId
    private Id id = new Id();

    @MapsId("categoryId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @MapsId("attributeId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attribute_id")
    private Attribute attribute;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private boolean required;

    public CategoryAttribute(Category category, Attribute attribute, int position, boolean required) {
        this.category = category;
        this.attribute = attribute;
        this.position = position;
        this.required = required;
        this.id = new Id(category.getId(), attribute.getId());
    }

    @Embeddable
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @EqualsAndHashCode
    public static class Id implements Serializable {
        @Column(name = "category_id")
        private Long categoryId;

        @Column(name = "attribute_id")
        private Long attributeId;
    }
}
