package com.nuali.repository;

import com.nuali.entity.*;
import jakarta.persistence.criteria.*;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.data.jpa.domain.Specification;

/** Critères de recherche du catalogue (requêtes paramétrées : aucune concaténation SQL). */
public final class ProductSpecs {
    private ProductSpecs() {}

    public static Specification<Product> visibles() {
        return (root, q, cb) -> {
            Join<Product, Category> cat = root.join("category");
            return cb.and(cb.isTrue(root.get("active")), cb.isTrue(cat.get("active")));
        };
    }

    /** Chaque mot doit apparaître dans le nom, la référence, la marque ou la catégorie. */
    public static Specification<Product> texte(String recherche) {
        if (recherche == null || recherche.isBlank()) {
            return null;
        }
        return (root, query, cb) -> {
            Join<Product, Brand> marque = root.join("brand", JoinType.LEFT);
            Join<Product, Category> cat = root.join("category", JoinType.LEFT);
            Predicate tous = cb.conjunction();
            for (String mot : recherche.toLowerCase().strip().split("\\s+")) {
                if (mot.isBlank()) {
                    continue;
                }
                String motif = "%" + mot.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                tous = cb.and(tous, cb.or(
                        cb.like(cb.lower(root.get("name")), motif),
                        cb.like(cb.lower(root.get("reference")), motif),
                        cb.like(cb.lower(root.get("shortDescription")), motif),
                        cb.like(cb.lower(marque.get("name")), motif),
                        cb.like(cb.lower(cat.get("name")), motif)));
            }
            return tous;
        };
    }

    /** Catégorie principale ou secondaire parmi {@code ids} (la catégorie demandée et ses descendantes). */
    public static Specification<Product> categories(Collection<Long> ids) {
        if (ids == null) {
            return null;
        }
        return (root, query, cb) -> {
            Subquery<Long> sq = query.subquery(Long.class);
            Root<Product> p2 = sq.from(Product.class);
            Join<Product, Category> extra = p2.join("extraCategories");
            sq.select(p2.get("id")).where(cb.equal(p2.get("id"), root.get("id")), extra.get("id").in(ids));
            return cb.or(root.get("category").get("id").in(ids), cb.exists(sq));
        };
    }

    public static Specification<Product> marques(List<String> slugs) {
        if (slugs == null || slugs.isEmpty()) {
            return null;
        }
        return (root, query, cb) -> root.join("brand").get("slug").in(slugs);
    }

    public static Specification<Product> prix(BigDecimal min, BigDecimal max) {
        if (min == null && max == null) {
            return null;
        }
        return (root, query, cb) -> {
            Predicate p = cb.conjunction();
            if (min != null) {
                p = cb.and(p, cb.greaterThanOrEqualTo(root.get("price"), min));
            }
            if (max != null) {
                p = cb.and(p, cb.lessThanOrEqualTo(root.get("price"), max));
            }
            return p;
        };
    }

    public static Specification<Product> enStock() {
        return (root, query, cb) -> {
            Subquery<Long> sq = query.subquery(Long.class);
            Root<ProductVariant> v = sq.from(ProductVariant.class);
            Join<ProductVariant, Inventory> inv = v.join("inventory");
            sq.select(v.get("id")).where(cb.equal(v.get("product"), root), cb.isTrue(v.get("active")),
                    cb.greaterThan(inv.get("quantity"), 0));
            return cb.exists(sq);
        };
    }

    public static Specification<Product> parmi(Collection<Long> ids) {
        return (root, query, cb) -> ids.isEmpty() ? cb.disjunction() : root.get("id").in(ids);
    }

    /** Caractéristiques : pour chaque code, au moins une des valeurs demandées. */
    public static Specification<Product> caracteristiques(Map<String, List<String>> filtres) {
        if (filtres == null || filtres.isEmpty()) {
            return null;
        }
        return (root, query, cb) -> {
            Predicate tous = cb.conjunction();
            for (var e : filtres.entrySet()) {
                Subquery<Long> sq = query.subquery(Long.class);
                Root<AttributeValue> av = sq.from(AttributeValue.class);
                sq.select(av.get("id")).where(cb.equal(av.get("product"), root),
                        cb.equal(av.get("attribute").get("code"), e.getKey()), av.get("value").in(e.getValue()));
                tous = cb.and(tous, cb.exists(sq));
            }
            return tous;
        };
    }
}
