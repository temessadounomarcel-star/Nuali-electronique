package com.nuali.util;

import java.util.Locale;

public final class Textes {
    private Textes() {}

    public static String nettoyer(String valeur) {
        if (valeur == null) {
            return null;
        }
        String v = valeur.strip().replaceAll("\\s+", " ");
        return v.isEmpty() ? null : v;
    }

    /**
     * Texte sur plusieurs lignes (description, composition) : espaces superflus retirés ligne par ligne, retours à
     * la ligne conservés (plusieurs lignes vides consécutives réduites à une). Vide : null.
     */
    public static String multiligne(String valeur) {
        if (valeur == null) {
            return null;
        }
        String v = valeur.lines().map(l -> l.strip().replaceAll("[ \\t]+", " "))
                .collect(java.util.stream.Collectors.joining("\n")).replaceAll("\n{3,}", "\n\n").strip();
        return v.isEmpty() ? null : v;
    }

    public static String email(String valeur) {
        return valeur == null ? null : valeur.strip().toLowerCase(Locale.ROOT);
    }

    public static String telephone(String valeur) {
        return valeur == null ? null : valeur.replaceAll("[\\s.-]", "");
    }

    /** Masque une adresse e-mail dans les journaux. */
    public static String masquer(String email) {
        if (email == null || !email.contains("@")) {
            return "***";
        }
        int at = email.indexOf('@');
        return email.charAt(0) + "***" + email.substring(at);
    }
}
