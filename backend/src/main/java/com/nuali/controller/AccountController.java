package com.nuali.controller;

import com.nuali.dto.AccountDtos.*;
import com.nuali.dto.CartDtos.SavedCart;
import com.nuali.dto.CatalogDtos.ProductCard;
import com.nuali.dto.OrderDtos.CancelRequest;
import com.nuali.dto.OrderDtos.OrderDetail;
import com.nuali.dto.OrderDtos.OrderSummary;
import com.nuali.dto.PageResponse;
import com.nuali.security.CurrentUser;
import com.nuali.service.AccountService;
import com.nuali.service.CartService;
import com.nuali.service.OrderService;
import com.nuali.service.ReviewService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Espace client")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService account;
    private final OrderService orders;
    private final CartService cart;
    private final ReviewService reviews;

    private static Long moi() {
        return CurrentUser.require().id();
    }

    // Commandes
    @GetMapping("/orders")
    public PageResponse<OrderSummary> orders(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
        return orders.mesCommandes(moi(), Math.max(page, 0), Math.min(Math.max(size, 1), 50));
    }

    @GetMapping("/orders/{id}")
    public OrderDetail order(@PathVariable Long id) {
        return orders.maCommande(moi(), id);
    }

    @PostMapping("/orders/{id}/cancel")
    public OrderDetail cancel(@PathVariable Long id, @Valid @RequestBody(required = false) CancelRequest r) {
        return orders.annulerParClient(moi(), id, r == null ? null : r.reason());
    }

    // Panier enregistré
    @GetMapping("/cart")
    public SavedCart savedCart() {
        return cart.panierEnregistre(moi());
    }

    @PutMapping("/cart")
    public SavedCart saveCart(@Valid @RequestBody SavedCart r) {
        return cart.enregistrer(moi(), r);
    }

    // Adresses
    @GetMapping("/addresses")
    public List<AddressDto> addresses() {
        return account.adresses(moi());
    }

    @PostMapping("/addresses")
    @ResponseStatus(HttpStatus.CREATED)
    public AddressDto createAddress(@Valid @RequestBody AddressRequest r) {
        return account.creerAdresse(moi(), r);
    }

    @PutMapping("/addresses/{id}")
    public AddressDto updateAddress(@PathVariable Long id, @Valid @RequestBody AddressRequest r) {
        return account.modifierAdresse(moi(), id, r);
    }

    @PostMapping("/addresses/{id}/default")
    public AddressDto defaultAddress(@PathVariable Long id) {
        return account.parDefaut(moi(), id);
    }

    @DeleteMapping("/addresses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(@PathVariable Long id) {
        account.supprimerAdresse(moi(), id);
    }

    // Favoris
    @GetMapping("/favorites")
    public List<ProductCard> favorites() {
        return account.favoris(moi());
    }

    @GetMapping("/favorites/ids")
    public List<Long> favoriteIds() {
        return account.idsFavoris(moi());
    }

    @PutMapping("/favorites/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addFavorite(@PathVariable Long productId) {
        account.ajouterFavori(moi(), productId);
    }

    @DeleteMapping("/favorites/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFavorite(@PathVariable Long productId) {
        account.retirerFavori(moi(), productId);
    }

    // Avis
    @GetMapping("/reviews/{productId}")
    public ResponseEntity<MyReview> myReview(@PathVariable Long productId) {
        return reviews.monAvis(moi(), productId).map(ResponseEntity::ok).orElse(ResponseEntity.noContent().build());
    }

    @PostMapping("/reviews")
    public MyReview review(@Valid @RequestBody ReviewRequest r) {
        return reviews.publier(moi(), r);
    }

    @DeleteMapping("/reviews/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(@PathVariable Long productId) {
        reviews.supprimerMonAvis(moi(), productId);
    }
}
