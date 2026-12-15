package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.*;
import com.nuali.entity.Coupon;
import com.nuali.entity.Product;
import com.nuali.entity.Promotion;
import com.nuali.enums.DiscountType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.CouponRepository;
import com.nuali.repository.ProductRepository;
import com.nuali.repository.PromotionRepository;
import com.nuali.util.MediaUrls;
import com.nuali.util.Textes;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Promotions (prix barrés sur une sélection de produits) et codes promo. */
@Service
@RequiredArgsConstructor
@Transactional
public class PromotionAdminService {
    private static final BigDecimal CENT = BigDecimal.valueOf(100);

    private final PromotionRepository promotionRepository;
    private final CouponRepository couponRepository;
    private final ProductRepository productRepository;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    // ------------------------------------------------------------------ Promotions

    @Transactional(readOnly = true)
    public List<PromotionDto> promotions() {
        return promotionRepository.toutesAvecProduits().stream().map(PromotionAdminService::dto).toList();
    }

    public PromotionDto creerPromotion(PromotionRequest r) {
        Promotion p = new Promotion();
        remplir(p, r);
        promotionRepository.save(p);
        audit.journaliser("PROMOTION_CREEE", "promotion", p.getId(), p.getName() + " (" + libelle(p.getType(), p.getValue()) + ")");
        evictor.catalogue();
        return dto(p);
    }

    public PromotionDto modifierPromotion(Long id, PromotionRequest r) {
        Promotion p = promotionRepository.findById(id).orElseThrow(() -> new NotFoundException("Promotion introuvable."));
        remplir(p, r);
        audit.journaliser("PROMOTION_MODIFIEE", "promotion", id, p.getName());
        evictor.catalogue();
        return dto(p);
    }

    public void supprimerPromotion(Long id) {
        Promotion p = promotionRepository.findById(id).orElseThrow(() -> new NotFoundException("Promotion introuvable."));
        promotionRepository.delete(p);
        audit.journaliser("PROMOTION_SUPPRIMEE", "promotion", id, p.getName());
        evictor.catalogue();
    }

    private void remplir(Promotion p, PromotionRequest r) {
        valeur(r.type(), r.value());
        if (!r.endsAt().isAfter(r.startsAt())) {
            throw new BusinessException("DATES_INVALIDES", "La date de fin doit être postérieure à la date de début.");
        }
        List<Product> produits = productRepository.findAllById(new HashSet<>(r.productIds()));
        if (produits.size() != new HashSet<>(r.productIds()).size()) {
            throw new BusinessException("PRODUIT_INVALIDE", "Un des produits sélectionnés n'existe plus.");
        }
        p.setName(Textes.nettoyer(r.name()));
        p.setDescription(Textes.nettoyer(r.description()));
        p.setType(r.type());
        p.setValue(r.value());
        p.setStartsAt(r.startsAt());
        p.setEndsAt(r.endsAt());
        p.setActive(r.active());
        p.getProducts().clear();
        p.getProducts().addAll(produits);
    }

    static PromotionDto dto(Promotion p) {
        return new PromotionDto(p.getId(), p.getName(), p.getDescription(), p.getType(), p.getValue(), p.getStartsAt(),
                p.getEndsAt(), p.isActive(), statut(p.isActive(), p.getStartsAt(), p.getEndsAt()),
                p.getProducts().stream().sorted(Comparator.comparing(Product::getName))
                        .map(x -> new ProductMini(x.getId(), x.getName(), x.getReference(),
                                MediaUrls.url(MediaUrls.PRODUITS, x.imagePrincipale()), x.getPrice())).toList());
    }

    // ------------------------------------------------------------------ Codes promo

    @Transactional(readOnly = true)
    public List<CouponDto> coupons() {
        return couponRepository.findAllByOrderByCreatedAtDesc().stream().map(PromotionAdminService::dto).toList();
    }

    public CouponDto creerCoupon(CouponRequest r) {
        String code = r.code().strip().toUpperCase();
        if (couponRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("CODE_EXISTANT", "Ce code promo existe déjà.");
        }
        Coupon c = new Coupon();
        c.setCode(code);
        remplir(c, r);
        couponRepository.save(c);
        audit.journaliser("CODE_PROMO_CREE", "coupon", c.getId(), code + " (" + libelle(c.getType(), c.getValue()) + ")");
        return dto(c);
    }

    public CouponDto modifierCoupon(Long id, CouponRequest r) {
        Coupon c = couponRepository.findById(id).orElseThrow(() -> new NotFoundException("Code promo introuvable."));
        String code = r.code().strip().toUpperCase();
        couponRepository.findByCodeIgnoreCase(code).filter(x -> !x.getId().equals(id)).ifPresent(x -> {
            throw new ConflictException("CODE_EXISTANT", "Ce code promo existe déjà.");
        });
        c.setCode(code);
        remplir(c, r);
        audit.journaliser("CODE_PROMO_MODIFIE", "coupon", id, code);
        return dto(c);
    }

    public void supprimerCoupon(Long id) {
        Coupon c = couponRepository.findById(id).orElseThrow(() -> new NotFoundException("Code promo introuvable."));
        couponRepository.delete(c);
        audit.journaliser("CODE_PROMO_SUPPRIME", "coupon", id, c.getCode());
    }

    private void remplir(Coupon c, CouponRequest r) {
        valeur(r.type(), r.value());
        if (r.startsAt() != null && r.endsAt() != null && !r.endsAt().isAfter(r.startsAt())) {
            throw new BusinessException("DATES_INVALIDES", "La date de fin doit être postérieure à la date de début.");
        }
        c.setDescription(Textes.nettoyer(r.description()));
        c.setType(r.type());
        c.setValue(r.value());
        c.setMinOrderAmount(r.minOrderAmount());
        c.setMaxDiscount(r.type() == DiscountType.PERCENT ? r.maxDiscount() : null);
        c.setUsageLimit(r.usageLimit());
        c.setUsageLimitPerUser(r.usageLimitPerUser());
        c.setStartsAt(r.startsAt());
        c.setEndsAt(r.endsAt());
        c.setActive(r.active());
    }

    static CouponDto dto(Coupon c) {
        String statut = c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit() ? "EXHAUSTED"
                : statut(c.isActive(), c.getStartsAt(), c.getEndsAt());
        return new CouponDto(c.getId(), c.getCode(), c.getDescription(), c.getType(), c.getValue(), c.getMinOrderAmount(),
                c.getMaxDiscount(), c.getUsageLimit(), c.getUsageLimitPerUser(), c.getUsedCount(), c.getStartsAt(),
                c.getEndsAt(), c.isActive(), statut);
    }

    // ------------------------------------------------------------------ Commun

    private static void valeur(DiscountType type, BigDecimal v) {
        if (type == DiscountType.PERCENT && v.compareTo(CENT) >= 0) {
            throw new BusinessException("VALEUR_INVALIDE", "Une réduction en pourcentage doit être inférieure à 100 %.");
        }
    }

    /** DISABLED, UPCOMING, ACTIVE ou EXPIRED. */
    static String statut(boolean actif, Instant debut, Instant fin) {
        Instant maintenant = Instant.now();
        if (!actif) {
            return "DISABLED";
        }
        if (debut != null && maintenant.isBefore(debut)) {
            return "UPCOMING";
        }
        if (fin != null && !maintenant.isBefore(fin)) {
            return "EXPIRED";
        }
        return "ACTIVE";
    }

    private static String libelle(DiscountType type, BigDecimal v) {
        return type == DiscountType.PERCENT ? "−" + v.stripTrailingZeros().toPlainString() + " %" : "−" + v;
    }
}
