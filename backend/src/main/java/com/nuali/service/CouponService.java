package com.nuali.service;

import com.nuali.dto.CartDtos.CouponResult;
import com.nuali.entity.Coupon;
import com.nuali.exception.BusinessException;
import com.nuali.repository.CouponRepository;
import com.nuali.repository.OrderRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Règles des codes promo : période, nombre d'utilisations (global et par client), montant minimum. */
@Service
@RequiredArgsConstructor
public class CouponService {
    private final CouponRepository couponRepository;
    private final OrderRepository orderRepository;
    private final SettingsService settings;

    /** Contrôle sans effet de bord, pour le devis du panier. */
    @Transactional(readOnly = true)
    public CouponResult evaluer(String code, BigDecimal sousTotal, Long userId, String email) {
        String c = code.strip().toUpperCase();
        Optional<Coupon> coupon = couponRepository.findByCodeIgnoreCase(c);
        if (coupon.isEmpty()) {
            return new CouponResult(c, false, "Ce code promo n'existe pas.", BigDecimal.ZERO);
        }
        String refus = refus(coupon.get(), sousTotal, userId, email);
        if (refus != null) {
            return new CouponResult(c, false, refus, BigDecimal.ZERO);
        }
        BigDecimal remise = coupon.get().remise(sousTotal);
        return new CouponResult(c, true, "Code appliqué : −" + remise + " " + settings.devise() + ".", remise);
    }

    /** Pendant la commande : verrouille le code, le valide et compte une utilisation. */
    @Transactional
    public Coupon consommer(String code, BigDecimal sousTotal, Long userId, String email) {
        Coupon coupon = couponRepository.verrouiller(code.strip())
                .orElseThrow(() -> new BusinessException("CODE_PROMO_INVALIDE", "Ce code promo n'existe pas."));
        String refus = refus(coupon, sousTotal, userId, email);
        if (refus != null) {
            throw new BusinessException("CODE_PROMO_INVALIDE", refus);
        }
        coupon.setUsedCount(coupon.getUsedCount() + 1);
        return coupon;
    }

    String refus(Coupon c, BigDecimal sousTotal, Long userId, String email) {
        Instant maintenant = Instant.now();
        if (!c.isActive()) {
            return "Ce code promo n'est plus actif.";
        }
        if (c.getStartsAt() != null && maintenant.isBefore(c.getStartsAt())) {
            return "Ce code promo n'est pas encore valable.";
        }
        if (c.getEndsAt() != null && !maintenant.isBefore(c.getEndsAt())) {
            return "Ce code promo a expiré.";
        }
        if (c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit()) {
            return "Ce code promo a atteint son nombre maximal d'utilisations.";
        }
        if (c.getMinOrderAmount() != null && sousTotal.compareTo(c.getMinOrderAmount()) < 0) {
            return "Ce code est valable dès " + c.getMinOrderAmount() + " " + settings.devise() + " d'achat.";
        }
        if (c.getUsageLimitPerUser() != null && (userId != null || email != null)
                && orderRepository.utilisationsCoupon(c.getId(), userId, email == null ? "" : email) >= c.getUsageLimitPerUser()) {
            return "Vous avez déjà utilisé ce code promo.";
        }
        if (sousTotal.signum() <= 0) {
            return "Ajoutez des articles pour utiliser ce code.";
        }
        return null;
    }
}
