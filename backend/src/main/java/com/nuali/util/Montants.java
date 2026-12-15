package com.nuali.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Montants {
    private Montants() {}

    public static BigDecimal arrondir(BigDecimal v) {
        return (v == null ? BigDecimal.ZERO : v).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal max0(BigDecimal v) {
        return v.signum() < 0 ? BigDecimal.ZERO.setScale(2) : v;
    }

    /** Pourcentage de remise entier (ex. 1000 → 850 : 15). */
    public static int pourcentageRemise(BigDecimal avant, BigDecimal apres) {
        if (avant == null || apres == null || avant.signum() <= 0 || apres.compareTo(avant) >= 0) {
            return 0;
        }
        return avant.subtract(apres).multiply(BigDecimal.valueOf(100)).divide(avant, 0, RoundingMode.HALF_UP).intValue();
    }
}
