package com.nuali.dto;

import com.nuali.dto.CatalogDtos.ImageDto;
import com.nuali.dto.OrderDtos.OrderSummary;
import com.nuali.enums.*;
import com.nuali.validation.MotDePasseFort;
import com.nuali.validation.Telephone;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class AdminDtos {
    private AdminDtos() {}

    // ------------------------------------------------------------------ Tableau de bord
    public record Kpis(BigDecimal revenue30d, BigDecimal revenueCollected, long orders30d, long ordersTotal,
                       long pendingOrders, long customers, long products, long activeProducts, long outOfStock,
                       long lowStock) {}

    public record DailySale(LocalDate day, long orders, BigDecimal amount) {}

    public record TopProduct(Long productId, String name, long quantity, BigDecimal amount) {}

    public record StatusCount(OrderStatus status, String label, long count) {}

    public record Dashboard(Kpis kpis, List<DailySale> sales, List<TopProduct> topProducts,
                            List<OrderSummary> recentOrders, List<StatusCount> statusCounts) {}

    // ------------------------------------------------------------------ Catégories, caractéristiques, marques, bannières
    public record CategoryAdmin(Long id, Long parentId, String name, String slug, String description, String image,
                                String icon, int position, boolean active, long productCount, List<CategoryAdmin> children) {}

    public record CategoryRequest(Long parentId,
                                  @NotBlank(message = "Le nom est obligatoire.") @Size(max = 100) String name,
                                  @Size(max = 120) @Pattern(regexp = "^$|^[a-z0-9]+(-[a-z0-9]+)*$",
                                          message = "Lettres minuscules, chiffres et tirets uniquement.") String slug,
                                  @Size(max = 1000) String description,
                                  @Size(max = 40) String icon,
                                  @Min(0) int position,
                                  boolean active,
                                  boolean removeImage) {}

    public record ReorderRequest(Long parentId, @NotNull List<Long> ids) {}

    public record CategoryAttributeDto(Long attributeId, String code, String name, AttributeType type, String unit,
                                       List<String> options, int position, boolean required, String inheritedFrom) {}

    public record CategoryAttributeItem(@NotNull Long attributeId, @Min(0) int position, boolean required) {}

    public record CategoryAttributesRequest(@NotNull List<@Valid CategoryAttributeItem> items) {}

    public record AttributeDto(Long id, String code, String name, AttributeType type, String unit, List<String> options,
                               boolean filterable) {}

    public record AttributeRequest(@Size(max = 60) @Pattern(regexp = "^$|^[a-z0-9_]+$",
                                           message = "Lettres minuscules, chiffres et _ uniquement.") String code,
                                   @NotBlank(message = "Le nom est obligatoire.") @Size(max = 100) String name,
                                   @NotNull AttributeType type,
                                   @Size(max = 20) String unit,
                                   @Size(max = 60) List<@Size(max = 60) String> options,
                                   boolean filterable) {}

    public record BrandAdmin(Long id, String name, String slug, String description, String logo, String website,
                             boolean featured, boolean active, long productCount) {}

    public record BrandRequest(@NotBlank(message = "Le nom est obligatoire.") @Size(max = 100) String name,
                               @Size(max = 1000) String description,
                               @Size(max = 255) @Pattern(regexp = "^$|^https?://.+", message = "Adresse web invalide (https://…).") String website,
                               boolean featured, boolean active, boolean removeLogo) {}

    public record BannerAdmin(Long id, String title, String subtitle, String image, String linkUrl, String linkLabel,
                              int position, boolean active) {}

    public record BannerRequest(@NotBlank(message = "Le titre est obligatoire.") @Size(max = 120) String title,
                                @Size(max = 255) String subtitle,
                                @Size(max = 255) @Pattern(regexp = "^$|^/.*|^https?://.+", message = "Lien invalide.") String linkUrl,
                                @Size(max = 60) String linkLabel,
                                @Min(0) int position, boolean active, boolean removeImage) {}

    // ------------------------------------------------------------------ Produits
    public record ProductAdminRow(Long id, String reference, String name, String slug, String image, String brand,
                                  String category, BigDecimal price, boolean active, boolean featured, int stock,
                                  int variantCount, int soldCount, String stockStatus) {}

    public record VariantAdmin(Long id, String name, String sku, String image, BigDecimal price, int position, boolean active,
                               int stock) {}

    public record AttributeValueDto(Long attributeId, String value) {}

    public record ProductAdminDetail(Long id, String reference, String name, String slug, String shortDescription,
                                     String description, Long brandId, Long categoryId, List<Long> extraCategoryIds,
                                     BigDecimal price, int warrantyMonths, int lowStockThreshold, boolean featured,
                                     boolean active, List<ImageDto> images, List<ImageDto> descriptionImages,
                                     List<VariantAdmin> variants,
                                     List<AttributeValueDto> attributes, int soldCount, boolean ordered,
                                     Instant createdAt, Instant updatedAt) {}

    public record VariantRequest(Long id,
                                 @NotBlank(message = "Nom de variante obligatoire.") @Size(max = 120) String name,
                                 @Size(max = 60) @Pattern(regexp = "^$|^[A-Za-z0-9._-]+$", message = "SKU : lettres, chiffres, . _ - uniquement.") String sku,
                                 @DecimalMin(value = "0.00", message = "Prix invalide.") @Digits(integer = 10, fraction = 2) BigDecimal price,
                                 boolean active,
                                 @Min(value = 0, message = "Stock initial invalide.") @Max(1_000_000) Integer initialStock) {}

    public record ProductRequest(@Size(max = 40) @Pattern(regexp = "^$|^[A-Za-z0-9._-]+$", message = "Référence : lettres, chiffres, . _ - uniquement.") String reference,
                                 @NotBlank(message = "Le nom est obligatoire.") @Size(max = 160) String name,
                                 @Size(max = 500) String shortDescription,
                                 @Size(max = 20000) String description,
                                 Long brandId,
                                 @NotNull(message = "La catégorie est obligatoire.") Long categoryId,
                                 @Size(max = 20) List<Long> extraCategoryIds,
                                 @NotNull(message = "Le prix est obligatoire.") @DecimalMin(value = "0.00", message = "Prix invalide.")
                                 @Digits(integer = 10, fraction = 2) BigDecimal price,
                                 @Min(0) @Max(120) int warrantyMonths,
                                 @Min(0) @Max(100000) int lowStockThreshold,
                                 boolean featured, boolean active,
                                 @NotEmpty(message = "Au moins une variante est nécessaire.") @Size(max = 50) List<@Valid VariantRequest> variants,
                                 @Size(max = 100) List<@Valid AttributeValueRequest> attributes) {}

    public record AttributeValueRequest(@NotNull Long attributeId, @Size(max = 255) String value) {}

    public record ImageOrderRequest(@NotNull List<Long> ids) {}

    // ------------------------------------------------------------------ Stock
    public record StockRow(Long variantId, Long productId, String productName, String reference, String variantName,
                           String sku, String image, int quantity, int threshold, String status, boolean active) {}

    public record StockMovementRequest(@NotNull Long variantId,
                                       @NotNull StockMovementType type,
                                       @Min(value = 0, message = "Quantité invalide.") @Max(1_000_000) int quantity,
                                       @Size(max = 255) String reason) {}

    public record MovementDto(Long id, Instant createdAt, StockMovementType type, int quantity, int quantityBefore,
                              int quantityAfter, String reason, Long productId, String productName, String variantName,
                              String sku, String user, Long orderId, String orderNumber) {}

    public record StockSummary(long outOfStock, long lowStock) {}

    // ------------------------------------------------------------------ Clients
    public record CustomerRow(Long id, String firstName, String lastName, String email, String phone, boolean active,
                              boolean emailVerified, Instant createdAt, Instant lastLoginAt, long orderCount,
                              BigDecimal totalSpent) {}

    public record CustomerDetail(CustomerRow customer, List<AccountDtos.AddressDto> addresses, List<OrderSummary> orders) {}

    public record ActiveRequest(boolean active) {}

    // ------------------------------------------------------------------ Promotions et codes promo
    public record ProductMini(Long id, String name, String reference, String image, BigDecimal price) {}

    public record PromotionDto(Long id, String name, String description, DiscountType type, BigDecimal value,
                               Instant startsAt, Instant endsAt, boolean active, String status, List<ProductMini> products) {}

    public record PromotionRequest(@NotBlank(message = "Le nom est obligatoire.") @Size(max = 120) String name,
                                   @Size(max = 500) String description,
                                   @NotNull DiscountType type,
                                   @NotNull @DecimalMin(value = "0.01", message = "Valeur invalide.") @Digits(integer = 10, fraction = 2) BigDecimal value,
                                   @NotNull(message = "Date de début obligatoire.") Instant startsAt,
                                   @NotNull(message = "Date de fin obligatoire.") Instant endsAt,
                                   boolean active,
                                   @NotEmpty(message = "Choisissez au moins un produit.") @Size(max = 500) List<Long> productIds) {}

    public record CouponDto(Long id, String code, String description, DiscountType type, BigDecimal value,
                            BigDecimal minOrderAmount, BigDecimal maxDiscount, Integer usageLimit, Integer usageLimitPerUser,
                            int usedCount, Instant startsAt, Instant endsAt, boolean active, String status) {}

    public record CouponRequest(@NotBlank(message = "Le code est obligatoire.") @Size(min = 3, max = 40)
                                @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Code : lettres, chiffres, _ et - uniquement.") String code,
                                @Size(max = 255) String description,
                                @NotNull DiscountType type,
                                @NotNull @DecimalMin(value = "0.01", message = "Valeur invalide.") @Digits(integer = 10, fraction = 2) BigDecimal value,
                                @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal minOrderAmount,
                                @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal maxDiscount,
                                @Min(1) Integer usageLimit,
                                @Min(1) Integer usageLimitPerUser,
                                Instant startsAt, Instant endsAt, boolean active) {}

    // ------------------------------------------------------------------ Avis
    public record ReviewAdmin(Long id, Long productId, String productName, String productSlug, String author, String email,
                              int rating, String title, String comment, boolean verifiedPurchase, ReviewStatus status,
                              Instant createdAt) {}

    public record ReviewStatusRequest(@NotNull ReviewStatus status) {}

    // ------------------------------------------------------------------ Livraison et paramètres
    public record ZoneAdmin(Long id, String name, BigDecimal fee, String delayLabel, int position, boolean active) {}

    public record ZoneRequest(@NotBlank(message = "Le nom est obligatoire.") @Size(max = 100) String name,
                              @NotNull @DecimalMin(value = "0.00", message = "Frais invalides.") @Digits(integer = 10, fraction = 2) BigDecimal fee,
                              @Size(max = 100) String delayLabel,
                              @Min(0) int position, boolean active) {}

    public record SettingsRequest(@NotNull Map<@NotBlank @Size(max = 60) String, @Size(max = 1000) String> values) {}

    // ------------------------------------------------------------------ Personnel, rôles, journal
    public record StaffDto(Long id, String email, String firstName, String lastName, String phone, String avatar, Long roleId,
                           String roleCode, String roleName, boolean active, Instant lastLoginAt, Instant createdAt) {}

    public record StaffCreateRequest(@NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80) String firstName,
                                     @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80) String lastName,
                                     @NotBlank(message = "L'e-mail est obligatoire.") @Email(message = "E-mail invalide.") @Size(max = 190) String email,
                                     @Telephone String phone,
                                     @NotNull(message = "Choisissez un rôle.") Long roleId,
                                     @NotBlank(message = "Le mot de passe est obligatoire.") @MotDePasseFort String password) {}

    public record StaffUpdateRequest(@NotBlank @Size(max = 80) String firstName,
                                     @NotBlank @Size(max = 80) String lastName,
                                     @Telephone String phone,
                                     @NotNull Long roleId,
                                     boolean active,
                                     @MotDePasseFort String newPassword) {}

    public record PermissionDto(String code, String name, String group) {}

    public record RoleDto(Long id, String code, String name, String description, boolean systemRole,
                          List<String> permissions, long userCount) {}

    public record RoleRequest(@Size(max = 40) @Pattern(regexp = "^$|^[A-Z0-9_]+$", message = "Code : majuscules, chiffres et _ uniquement.") String code,
                              @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80) String name,
                              @Size(max = 255) String description,
                              @NotNull List<String> permissions) {}

    public record AuditDto(Long id, Instant createdAt, String userEmail, String action, String entityType, String entityId,
                           String details, String ip) {}
}
