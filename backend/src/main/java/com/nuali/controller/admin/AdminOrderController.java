package com.nuali.controller.admin;

import com.nuali.dto.OrderDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.enums.OrderStatus;
import com.nuali.service.OrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — commandes")
@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ORDER_MANAGE')")
public class AdminOrderController {
    private final OrderService orders;

    @GetMapping
    public PageResponse<OrderSummary> list(@RequestParam(required = false) OrderStatus status, @RequestParam(required = false) String q,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                           @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return orders.chercher(status, q, from, to, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    @GetMapping("/{id}")
    public OrderDetail detail(@PathVariable Long id) {
        return orders.detail(id);
    }

    @PostMapping("/{id}/status")
    public OrderDetail status(@PathVariable Long id, @Valid @RequestBody StatusRequest r) {
        return orders.changerStatut(id, r);
    }

    @PostMapping("/{id}/payment")
    public OrderDetail payment(@PathVariable Long id, @Valid @RequestBody PaymentUpdateRequest r) {
        return orders.majPaiement(id, r);
    }
}
