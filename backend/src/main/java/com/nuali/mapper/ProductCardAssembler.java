package com.nuali.mapper;

import com.nuali.dto.CatalogDtos.ProductCard;
import com.nuali.entity.Product;
import com.nuali.entity.ProductVariant;
import com.nuali.entity.Promotion;
import com.nuali.service.PricingService;
import com.nuali.util.MediaUrls;
import com.nuali.util.Montants;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Construit les cartes produit d'une liste en chargeant les promotions en une seule requête. */
@Component
@RequiredArgsConstructor
public class ProductCardAssembler {
    /** Un produit est « nouveau » pendant 30 jours. */
    public static final Duration NOUVEAUTE = Duration.ofDays(30);
    private final PricingService pricing;

    public List<ProductCard> cartes(List<Product> produits) {
        Map<Long, Promotion> promos = pricing.promotions(produits.stream().map(Product::getId).toList());
        return produits.stream().map(p -> carte(p, promos.get(p.getId()))).toList();
    }

    public static ProductCard carte(Product p, Promotion promo) {
        List<ProductVariant> actives = p.variantesActives();
        BigDecimal prix = actives.stream().map(ProductVariant::prixEffectif).min(Comparator.naturalOrder()).orElse(p.getPrice());
        BigDecimal prixFinal = PricingService.prixFinal(prix, promo);
        int stock = actives.stream().mapToInt(ProductVariant::quantite).sum();
        return new ProductCard(p.getId(), p.getSlug(), p.getName(), p.getReference(),
                p.getBrand() == null ? null : p.getBrand().getName(), p.getCategory().getName(),
                MediaUrls.url(MediaUrls.PRODUITS, p.imagePrincipale()), prix, prixFinal,
                Montants.pourcentageRemise(prix, prixFinal), promo == null || prixFinal.compareTo(prix) >= 0 ? null : PricingService.info(promo),
                stock > 0, stock, p.getRatingAvg(), p.getRatingCount(), estNouveau(p), p.isFeatured(), actives.size(),
                actives.size() == 1 ? actives.get(0).getId() : null);
    }

    public static boolean estNouveau(Product p) {
        return p.getCreatedAt() != null && p.getCreatedAt().isAfter(Instant.now().minus(NOUVEAUTE));
    }
}
