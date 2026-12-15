package com.nuali.service;

import com.nuali.dto.CartDtos.*;
import com.nuali.entity.*;
import com.nuali.repository.*;
import com.nuali.util.MediaUrls;
import com.nuali.util.Montants;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Devis du panier : le navigateur n'envoie que des variantes et des quantités ; prix, promotions, code promo,
 * frais de livraison et disponibilités sont toujours recalculés ici. Gère aussi le panier enregistré des clients.
 */
@Service
@RequiredArgsConstructor
public class CartService {
    private final ProductVariantRepository variantRepository;
    private final DeliveryZoneRepository zoneRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final CouponService couponService;
    private final PricingService pricing;
    private final SettingsService settings;

    /** Regroupe les lignes d'une même variante (quantités additionnées), en conservant l'ordre d'arrivée. */
    public static Map<Long, Integer> fusionner(List<CartItemRequest> items) {
        Map<Long, Integer> m = new LinkedHashMap<>();
        for (CartItemRequest i : items) {
            if (i != null && i.variantId() != null && i.quantity() > 0) {
                m.merge(i.variantId(), i.quantity(), Integer::sum);
            }
        }
        return m;
    }

    @Transactional(readOnly = true)
    public CartQuote devis(QuoteRequest request, Long userId, String email) {
        Map<Long, Integer> demandes = fusionner(request.items());
        Map<Long, ProductVariant> variantes = new HashMap<>();
        variantRepository.avecProduit(demandes.keySet()).forEach(v -> variantes.put(v.getId(), v));
        Map<Long, Promotion> promos = pricing.promotions(variantes.values().stream().map(v -> v.getProduct().getId()).distinct().toList());
        int maxParArticle = settings.quantiteMaxParArticle();

        List<CartLine> lignes = new ArrayList<>();
        BigDecimal sousTotal = BigDecimal.ZERO;
        int articles = 0;
        for (var e : demandes.entrySet()) {
            ProductVariant v = variantes.get(e.getKey());
            if (v == null) {
                lignes.add(new CartLine(e.getKey(), null, null, "Article supprimé", "", "", null, BigDecimal.ZERO,
                        BigDecimal.ZERO, 0, e.getValue(), 0, BigDecimal.ZERO, false, "Cet article n'existe plus."));
                continue;
            }
            Product p = v.getProduct();
            boolean vendable = p.isActive() && v.isActive();
            int max = vendable ? Math.min(maxParArticle, v.quantite()) : 0;
            int quantite = Math.min(e.getValue(), max);
            BigDecimal origine = Montants.arrondir(v.prixEffectif());
            BigDecimal unitaire = PricingService.prixFinal(origine, promos.get(p.getId()));
            BigDecimal total = Montants.arrondir(unitaire.multiply(BigDecimal.valueOf(quantite)));
            String message = !vendable ? "Article retiré de la vente."
                    : max == 0 ? "Rupture de stock."
                    : quantite < e.getValue() ? "Quantité ajustée : " + max + " maximum." : null;
            lignes.add(new CartLine(v.getId(), p.getId(), p.getSlug(), p.getName(), v.getName(), v.getSku(),
                    MediaUrls.url(MediaUrls.PRODUITS, v.imageAffichee()), unitaire, origine, quantite, e.getValue(), max,
                    total, quantite > 0, message));
            sousTotal = sousTotal.add(total);
            articles += quantite;
        }
        sousTotal = Montants.arrondir(sousTotal);

        CouponResult coupon = null;
        BigDecimal remise = BigDecimal.ZERO.setScale(2);
        if (request.couponCode() != null && !request.couponCode().isBlank()) {
            coupon = couponService.evaluer(request.couponCode(), sousTotal, userId, email);
            if (coupon.valid()) {
                remise = coupon.discount();
            }
        }
        BigDecimal seuil = settings.seuilLivraisonOfferte();
        BigDecimal frais = BigDecimal.ZERO.setScale(2);
        boolean offerte = false;
        if (request.zoneId() != null && articles > 0) {
            DeliveryZone zone = zoneRepository.findById(request.zoneId()).filter(DeliveryZone::isActive).orElse(null);
            if (zone != null) {
                frais = Montants.arrondir(zone.getFee());
                if (seuil.signum() > 0 && sousTotal.subtract(remise).compareTo(seuil) >= 0) {
                    offerte = frais.signum() > 0;
                    frais = BigDecimal.ZERO.setScale(2);
                }
            }
        }
        BigDecimal total = Montants.arrondir(Montants.max0(sousTotal.subtract(remise)).add(frais));
        return new CartQuote(lignes, articles, sousTotal, remise, coupon, frais, offerte, seuil, total, settings.devise());
    }

    // ------------------------------------------------------------------ Panier enregistré (clients connectés)

    @Transactional(readOnly = true)
    public SavedCart panierEnregistre(Long userId) {
        return cartRepository.findByUserId(userId)
                .map(c -> new SavedCart(c.getItems().stream()
                        .filter(i -> i.getVariant().isActive() && i.getVariant().getProduct().isActive())
                        .map(i -> new CartItemRequest(i.getVariant().getId(), i.getQuantity())).toList()))
                .orElse(new SavedCart(List.of()));
    }

    /** Remplace le panier enregistré (le navigateur envoie l'état complet après chaque modification). */
    @Transactional
    public SavedCart enregistrer(Long userId, SavedCart panier) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseGet(() -> cartRepository.save(new Cart(userRepository.getReferenceById(userId))));
        Map<Long, Integer> voulu = fusionner(panier.items());
        Map<Long, ProductVariant> existantes = new HashMap<>();
        variantRepository.findAllById(voulu.keySet()).forEach(v -> existantes.put(v.getId(), v));
        int max = Math.max(settings.quantiteMaxParArticle(), 1);
        cart.getItems().removeIf(i -> !voulu.containsKey(i.getVariant().getId()) || !existantes.containsKey(i.getVariant().getId()));
        for (var e : voulu.entrySet()) {
            ProductVariant v = existantes.get(e.getKey());
            if (v == null) {
                continue;
            }
            int q = Math.min(e.getValue(), max);
            cart.getItems().stream().filter(i -> i.getVariant().getId().equals(e.getKey())).findFirst()
                    .ifPresentOrElse(i -> i.setQuantity(q), () -> cart.getItems().add(new CartItem(cart, v, q)));
        }
        cart.setUpdatedAt(Instant.now());
        return panierEnregistre(userId);
    }

    @Transactional
    public void retirer(Long userId, Collection<Long> variantIds) {
        cartRepository.findByUserId(userId).ifPresent(c -> c.getItems().removeIf(i -> variantIds.contains(i.getVariant().getId())));
    }
}
