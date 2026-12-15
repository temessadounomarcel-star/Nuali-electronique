package com.nuali.util;

/** Dossiers d'upload et URL publiques des fichiers (servis sous /uploads/**). */
public final class MediaUrls {
    public static final String PRODUITS = "produits";
    public static final String CATEGORIES = "categories";
    public static final String MARQUES = "marques";
    public static final String BANNIERES = "bannieres";
    public static final String AVATARS = "avatars";

    private MediaUrls() {}

    public static String url(String dossier, String fichier) {
        if (fichier == null || fichier.isBlank()) {
            return null;
        }
        return "/uploads/" + dossier + "/" + fichier;
    }
}
