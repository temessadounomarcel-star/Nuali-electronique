package com.nuali.security;

/** Codes des permissions (table permissions), utilisés dans les {@code @PreAuthorize}. */
public final class Permissions {
    private Permissions() {}

    public static final String DASHBOARD_VIEW = "DASHBOARD_VIEW";
    public static final String CATALOG_MANAGE = "CATALOG_MANAGE";
    public static final String PRODUCT_MANAGE = "PRODUCT_MANAGE";
    public static final String STOCK_MANAGE = "STOCK_MANAGE";
    public static final String ORDER_MANAGE = "ORDER_MANAGE";
    public static final String CUSTOMER_VIEW = "CUSTOMER_VIEW";
    public static final String CUSTOMER_MANAGE = "CUSTOMER_MANAGE";
    public static final String PROMOTION_MANAGE = "PROMOTION_MANAGE";
    public static final String REVIEW_MANAGE = "REVIEW_MANAGE";
    public static final String SETTINGS_MANAGE = "SETTINGS_MANAGE";
    public static final String STAFF_MANAGE = "STAFF_MANAGE";
    public static final String AUDIT_VIEW = "AUDIT_VIEW";

    /** Codes des rôles système. */
    public static final String ROLE_SUPER_ADMIN = "SUPER_ADMIN";
    public static final String ROLE_CUSTOMER = "CUSTOMER";
}
