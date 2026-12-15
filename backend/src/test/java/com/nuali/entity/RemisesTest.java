package com.nuali.entity;

import static org.assertj.core.api.Assertions.assertThat;

import com.nuali.enums.DiscountType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;

/** Calculs de promotions (prix produit) et de codes promo (sous-total). */
class RemisesTest {
    private static BigDecimal bd(String v) {
        return new BigDecimal(v);
    }

    private static Promotion promo(DiscountType type, String valeur) {
        Promotion p = new Promotion();
        p.setType(type);
        p.setValue(bd(valeur));
        p.setActive(true);
        p.setStartsAt(Instant.now().minus(1, ChronoUnit.DAYS));
        p.setEndsAt(Instant.now().plus(1, ChronoUnit.DAYS));
        return p;
    }

    private static Coupon coupon(DiscountType type, String valeur, String plafond) {
        Coupon c = new Coupon();
        c.setType(type);
        c.setValue(bd(valeur));
        c.setMaxDiscount(plafond == null ? null : bd(plafond));
        return c;
    }

    @Test
    void promotionPourcentageEtMontantFixe() {
        assertThat(promo(DiscountType.PERCENT, "15").appliquer(bd("1000.00"))).isEqualByComparingTo("850.00");
        assertThat(promo(DiscountType.PERCENT, "33").appliquer(bd("99.99"))).isEqualByComparingTo("66.99");
        assertThat(promo(DiscountType.FIXED, "200").appliquer(bd("1000.00"))).isEqualByComparingTo("800.00");
        // Jamais de prix négatif, même avec une remise supérieure au prix ou à 100 %.
        assertThat(promo(DiscountType.FIXED, "5000").appliquer(bd("1000.00"))).isEqualByComparingTo("0.00");
        assertThat(promo(DiscountType.PERCENT, "150").appliquer(bd("1000.00"))).isEqualByComparingTo("0.00");
    }

    @Test
    void periodeDeValidite() {
        Promotion p = promo(DiscountType.PERCENT, "10");
        assertThat(p.enCours(Instant.now())).isTrue();
        assertThat(p.enCours(Instant.now().plus(2, ChronoUnit.DAYS))).isFalse();
        assertThat(p.enCours(Instant.now().minus(2, ChronoUnit.DAYS))).isFalse();
        p.setActive(false);
        assertThat(p.enCours(Instant.now())).isFalse();
    }

    @Test
    void couponPlafonneEtBorneAuSousTotal() {
        assertThat(coupon(DiscountType.PERCENT, "10", null).remise(bd("1500.00"))).isEqualByComparingTo("150.00");
        assertThat(coupon(DiscountType.PERCENT, "10", "100").remise(bd("1500.00"))).isEqualByComparingTo("100.00");
        assertThat(coupon(DiscountType.FIXED, "300", null).remise(bd("120.00"))).isEqualByComparingTo("120.00");
    }
}
