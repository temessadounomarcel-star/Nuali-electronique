package com.nuali.util;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;

/** Identifiants d'URL lisibles : « Écouteurs Bluetooth Pro » → « ecouteurs-bluetooth-pro ». */
public final class Slugs {
    private Slugs() {}

    public static String slugifier(String texte) {
        if (texte == null) {
            return "";
        }
        String s = Normalizer.normalize(texte, Normalizer.Form.NFD).replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (s.length() > 150) {
            s = s.substring(0, 150).replaceAll("-+$", "");
        }
        return s.isEmpty() ? "element" : s;
    }

    /** Slug unique : ajoute -2, -3… tant que {@code existe} le signale comme pris. */
    public static String unique(String texte, Predicate<String> existe) {
        String base = slugifier(texte);
        String candidat = base;
        for (int i = 2; existe.test(candidat); i++) {
            candidat = base + "-" + i;
        }
        return candidat;
    }
}
