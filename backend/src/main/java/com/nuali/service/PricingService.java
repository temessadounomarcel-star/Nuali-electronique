package com.nuali.service;

import com.nuali.dto.CatalogDtos.PromoInfo;
import com.nuali.entity.Promotion;
import com.nuali.repository.PromotionRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Prix promotionnels : pour chaque produit, la promotion en cours la plus avantageuse pour le client.
 * Utilisé par le catalogue, le devis du panier et la commande (même calcul partout).
 */
@Service
@RequiredArgsConstructor
public class PricingService {
    private final PromotionRepository promotionRepository;

    /** Promotions en cours par identifiant de produit. */
    public Map<Long, Promotion> promotions(Collection<Long> productIds) {
        Map<Long, Promotion> resultat = new HashMap<>();
        if (productIds == null || productIds.isEmpty()) {
            return resultat;
        }
        Instant maintenant = Instant.now();
        for (Object[] ligne : promotionRepository.enCoursPour(productIds, maintenant)) {
            Long id = (Long) ligne[0];
            BigDecimal prix = (BigDecimal) ligne[1];
            Promotion promo = (Promotion) ligne[2];
            Promotion actuelle = resultat.get(id);
            if (actuelle == null || promo.appliquer(prix).compareTo(actuelle.appliquer(prix)) < 0) {
                resultat.put(id, promo);
            }
        }
        return resultat;
    }

    public static BigDecimal prixFinal(BigDecimal prix, Promotion promo) {
        return promo == null ? prix : promo.appliquer(prix);
    }

    public static PromoInfo info(Promotion promo) {
        return promo == null ? null : new PromoInfo(promo.getName(), promo.getType().name(), promo.getValue(), promo.getEndsAt());
    }
}
