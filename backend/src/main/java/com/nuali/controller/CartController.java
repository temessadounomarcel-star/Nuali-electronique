package com.nuali.controller;

import com.nuali.dto.CartDtos.CartQuote;
import com.nuali.dto.CartDtos.QuoteRequest;
import com.nuali.dto.OrderDtos.CheckoutRequest;
import com.nuali.dto.OrderDtos.OrderDetail;
import com.nuali.security.AuthPrincipal;
import com.nuali.security.CurrentUser;
import com.nuali.service.CartService;
import com.nuali.service.CheckoutService;
import com.nuali.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Panier et commande (public)")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CartController {
    private final CartService cartService;
    private final CheckoutService checkoutService;
    private final OrderService orderService;

    @Operation(summary = "Devis du panier : prix, promotions, code promo, livraison et disponibilités recalculés")
    @PostMapping("/cart/quote")
    public CartQuote quote(@Valid @RequestBody QuoteRequest r) {
        AuthPrincipal p = CurrentUser.optional().filter(x -> !x.staff()).orElse(null);
        return cartService.devis(r, p == null ? null : p.id(), p == null ? null : p.email());
    }

    @Operation(summary = "Validation de la commande (client connecté ou invité), paiement à la livraison")
    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDetail checkout(@Valid @RequestBody CheckoutRequest r) {
        return checkoutService.commander(r, CurrentUser.optional().orElse(null));
    }

    @Operation(summary = "Suivi d'une commande par son code de suivi (non devinable)")
    @GetMapping("/orders/track/{code}")
    public OrderDetail track(@PathVariable String code) {
        return orderService.suivre(code.length() > 40 ? code.substring(0, 40) : code);
    }
}
