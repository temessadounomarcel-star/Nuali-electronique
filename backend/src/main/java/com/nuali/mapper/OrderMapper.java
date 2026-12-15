package com.nuali.mapper;

import com.nuali.dto.OrderDtos.*;
import com.nuali.entity.Order;
import com.nuali.entity.OrderItem;
import com.nuali.entity.Payment;
import com.nuali.enums.OrderStatus;
import com.nuali.util.MediaUrls;
import java.util.List;

public final class OrderMapper {
    private OrderMapper() {}

    public static OrderSummary resume(Order o) {
        return new OrderSummary(o.getId(), o.getOrderNumber(), o.getStatus(), o.getStatus().libelle(), o.getTotal(),
                o.nombreArticles(), o.getCreatedAt(), o.fullName(), o.getEmail(),
                o.getPayment() == null ? null : o.getPayment().getStatus(), o.getUser() == null);
    }

    /** @param personnel vrai pour l'administration (auteurs de l'historique visibles, transitions possibles) */
    public static OrderDetail detail(Order o, boolean personnel) {
        Payment pay = o.getPayment();
        List<OrderStatus> suivants = personnel ? List.copyOf(o.getStatus().suivants()) : List.of();
        return new OrderDetail(o.getId(), o.getOrderNumber(), o.getTrackingCode(), o.getStatus(), o.getStatus().libelle(),
                o.getCreatedAt(), o.getUpdatedAt(), o.getFirstName(), o.getLastName(), o.getEmail(), o.getPhone(),
                o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getDeliveryZoneName(), o.getNotes(),
                o.getItems().stream().map(OrderMapper::ligne).toList(), o.getSubtotal(), o.getDiscountAmount(),
                o.getCouponCode(), o.getShippingFee(), o.getTotal(),
                pay == null ? null : new PaymentDto(pay.getMethod().name(), pay.getStatus(), pay.getAmount(), pay.getPaidAt(),
                        personnel ? pay.getTransactionRef() : null),
                o.getHistory().stream().map(h -> new StatusEntry(h.getStatus(), h.getStatus().libelle(), h.getNote(),
                        personnel && h.getUser() != null ? h.getUser().fullName() : null, h.getCreatedAt())).toList(),
                suivants, o.getStatus() == OrderStatus.PENDING, o.getCancelReason(),
                personnel && o.getUser() != null ? o.getUser().getId() : null);
    }

    static OrderItemDto ligne(OrderItem i) {
        return new OrderItemDto(i.getProduct() == null ? null : i.getProduct().getId(),
                i.getProduct() == null ? null : i.getProduct().getSlug(), i.getProductName(), i.getVariantName(), i.getSku(),
                MediaUrls.url(MediaUrls.PRODUITS, i.getImage()), i.getUnitPrice(), i.getOriginalPrice(), i.getQuantity(),
                i.getLineTotal());
    }
}
