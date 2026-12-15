package com.nuali.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "product_images")
@Getter
@Setter
@NoArgsConstructor
public class ProductImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(length = 160)
    private String alt;

    @Column(nullable = false)
    private int position;

    public ProductImage(Product product, String fileName, int position) {
        this.product = product;
        this.fileName = fileName;
        this.position = position;
    }
}
