package com.nuali.dto;

import com.nuali.dto.CartDtos.CartItemRequest;
import com.nuali.enums.OrderStatus;
import com.nuali.enums.PaymentStatus;
import com.nuali.validation.Telephone;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record CheckoutRequest(
            @NotEmpty(message = "Votre panier est vide.") @Size(max = 100) List<@Valid CartItemRequest> items,
            @NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80) String firstName,
            @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80) String lastName,
            @NotBlank(message = "L'e-mail est obligatoire.") @Email(message = "E-mail invalide.") @Size(max = 190) String email,
            @NotBlank(message = "Le téléphone est obligatoire.") @Telephone String phone,
            @NotBlank(message = "L'adresse est obligatoire.") @Size(max = 255) String addressLine1,
            @Size(max = 255) String addressLine2,
            @NotBlank(message = "La ville est obligatoire.") @Size(max = 100) String city,
            @NotNull(message = "Choisissez un mode de livraison.") Long zoneId,
            @Size(max = 1000) String notes,
            @Size(max = 40) String couponCode,
            boolean saveAddress) {}

    public record OrderItemDto(Long productId, String productSlug, String productName, String variantName, String sku,
                               String image, BigDecimal unitPrice, BigDecimal originalPrice, int quantity, BigDecimal lineTotal) {}

    public record PaymentDto(String method, PaymentStatus status, BigDecimal amount, Instant paidAt, String transactionRef) {}

    public record StatusEntry(OrderStatus status, String label, String note, String by, Instant createdAt) {}

    public record OrderSummary(Long id, String orderNumber, OrderStatus status, String statusLabel, BigDecimal total,
                               int itemCount, Instant createdAt, String customerName, String email,
                               PaymentStatus paymentStatus, boolean guest) {}

    public record OrderDetail(Long id, String orderNumber, String trackingCode, OrderStatus status, String statusLabel,
                              Instant createdAt, Instant updatedAt, String firstName, String lastName, String email,
                              String phone, String addressLine1, String addressLine2, String city, String deliveryZone,
                              String notes, List<OrderItemDto> items, BigDecimal subtotal, BigDecimal discountAmount,
                              String couponCode, BigDecimal shippingFee, BigDecimal total, PaymentDto payment,
                              List<StatusEntry> history, List<OrderStatus> nextStatuses, boolean cancellable,
                              String cancelReason, Long userId) {}

    public record StatusRequest(@NotNull OrderStatus status, @Size(max = 500) String note) {}

    public record PaymentUpdateRequest(@NotNull PaymentStatus status, @Size(max = 100) String transactionRef) {}

    public record CancelRequest(@Size(max = 500) String reason) {}
}
