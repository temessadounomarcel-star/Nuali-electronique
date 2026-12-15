package com.nuali.entity;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Page de contenu du site (confidentialité, qui sommes-nous, aide…), modifiable par le super administrateur. */
@Entity
@Table(name = "site_pages")
@Getter
@Setter
@NoArgsConstructor
public class SitePage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60, unique = true, updatable = false)
    private String slug;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, columnDefinition = "MEDIUMTEXT")
    private String content;

    @Column(nullable = false)
    private int position;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void horodater() {
        updatedAt = Instant.now();
    }
}
