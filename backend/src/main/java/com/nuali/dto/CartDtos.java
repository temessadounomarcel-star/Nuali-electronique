package com.nuali.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {
    private CartDtos() {}

    /** Seuls la variante et la quantité viennent du navigateur : les prix sont toujours relus en base. */
    public record CartItemRequest(@NotNull Long variantId, @Min(1) @Max(999) int quantity) {}

    public record QuoteRequest(@NotNull @Size(max = 100) List<@Valid CartItemRequest> items, Long zoneId,
                               @Size(max = 40) String couponCode) {}

    public record CartLine(Long variantId, Long productId, String productSlug, String productName, String variantName,
                           String sku, String image, BigDecimal unitPrice, BigDecimal originalPrice, int quantity,
                           int requestedQuantity, int maxQuantity, BigDecimal lineTotal, boolean available, String message) {}

    public record CouponResult(String code, boolean valid, String message, BigDecimal discount) {}

    public record CartQuote(List<CartLine> lines, int itemCount, BigDecimal subtotal, BigDecimal discount,
                            CouponResult coupon, BigDecimal shippingFee, boolean freeShipping,
                            BigDecimal freeShippingThreshold, BigDecimal total, String currency) {}

    public record StockProblem(Long variantId, String productName, String variantName, int requested, int available) {}

    public record SavedCart(@NotNull @Size(max = 100) List<@Valid CartItemRequest> items) {}
}
