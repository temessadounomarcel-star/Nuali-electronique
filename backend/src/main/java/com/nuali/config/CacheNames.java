package com.nuali.config;

/** Caches Redis du catalogue public (aucune donnée personnelle). */
public final class CacheNames {
    private CacheNames() {}

    public static final String CATEGORIES = "categories";
    public static final String BRANDS = "brands";
    public static final String HOME = "home";
    public static final String SETTINGS = "settings";
    public static final String ZONES = "zones";

    public static final String[] TOUS = {CATEGORIES, BRANDS, HOME, SETTINGS, ZONES};
}
