package com.nuali.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record CategoryRef(Long id, String name, String slug) {}

    public record CategoryNode(Long id, String name, String slug, String icon, String image, String description,
                               long productCount, List<CategoryNode> children) {}

    public record CategoryDetail(Long id, String name, String slug, String icon, String image, String description,
                                 List<CategoryRef> breadcrumb, List<CategoryNode> children) {}

    public record BrandDto(Long id, String name, String slug, String logo, String description, String website,
                           long productCount) {}

    public record PromoInfo(String name, String type, BigDecimal value, Instant endsAt) {}

    /** Carte produit (listes, recherche, accueil). Prix « à partir de » la variante la moins chère. */
    public record ProductCard(Long id, String slug, String name, String reference, String brand, String category,
                              String image, BigDecimal price, BigDecimal finalPrice, int discountPercent,
                              PromoInfo promotion, boolean inStock, int stock, BigDecimal rating, int ratingCount,
                              boolean isNew, boolean featured, int variantCount, Long defaultVariantId) {}

    public record ImageDto(Long id, String url, String alt) {}

    /** image : photo propre à la variante, null si elle reprend les photos du produit. */
    public record VariantDto(Long id, String name, String sku, String image, BigDecimal price, BigDecimal finalPrice,
                             int stock, boolean inStock) {}

    public record SpecDto(String code, String name, String value) {}

    public record ProductDetail(Long id, String slug, String name, String reference, String shortDescription,
                                String description, BrandDto brand, List<CategoryRef> breadcrumb,
                                List<ImageDto> images, List<ImageDto> descriptionImages, List<VariantDto> variants, List<SpecDto> specs,
                                BigDecimal price, BigDecimal finalPrice, int discountPercent, PromoInfo promotion,
                                int warrantyMonths, boolean inStock, int stock, BigDecimal rating, int ratingCount,
                                boolean isNew) {}

    public record FacetBrand(String slug, String name, long count) {}

    /** value : valeur brute à renvoyer dans le filtre ; label : valeur affichée (unité, Oui/Non). */
    public record FacetValue(String value, String label, long count) {}

    public record FacetAttribute(String code, String name, String unit, List<FacetValue> values) {}

    public record Facets(List<FacetBrand> brands, BigDecimal minPrice, BigDecimal maxPrice, List<FacetAttribute> attributes,
                         long total) {}

    public record Suggestions(List<ProductCard> products, List<CategoryRef> categories, List<BrandDto> brands) {}

    public record BannerDto(Long id, String title, String subtitle, String image, String linkUrl, String linkLabel) {}

    public record HomeData(List<BannerDto> banners, List<CategoryNode> categories, List<ProductCard> featured,
                           List<ProductCard> newest, List<ProductCard> bestSellers, List<ProductCard> promotions,
                           List<BrandDto> brands) {}

    public record ReviewDto(Long id, int rating, String title, String comment, String author, boolean verifiedPurchase,
                            Instant createdAt) {}

    public record ReviewSummary(BigDecimal average, int count, List<Long> distribution) {}

    public record ZoneDto(Long id, String name, BigDecimal fee, String delayLabel) {}

    public record PublicSettings(String storeName, String currency, BigDecimal freeShippingThreshold, int maxQuantityPerItem,
                                 String contactEmail, String contactPhone, String contactAddress, String openingHours,
                                 String announcement) {}
}
