package com.nuali.enums;

import java.util.EnumSet;
import java.util.Set;

/**
 * Cycle de vie d'une commande :
 * PENDING → CONFIRMED → PREPARING → SHIPPED → DELIVERED, annulation possible avant la livraison.
 */
public enum OrderStatus {
    PENDING, CONFIRMED, PREPARING, SHIPPED, DELIVERED, CANCELLED;

    public Set<OrderStatus> suivants() {
        return switch (this) {
            case PENDING -> EnumSet.of(CONFIRMED, CANCELLED);
            case CONFIRMED -> EnumSet.of(PREPARING, CANCELLED);
            case PREPARING -> EnumSet.of(SHIPPED, CANCELLED);
            case SHIPPED -> EnumSet.of(DELIVERED, CANCELLED);
            case DELIVERED, CANCELLED -> EnumSet.noneOf(OrderStatus.class);
        };
    }

    public boolean peutPasserA(OrderStatus cible) {
        return suivants().contains(cible);
    }

    public String libelle() {
        return switch (this) {
            case PENDING -> "En attente";
            case CONFIRMED -> "Confirmée";
            case PREPARING -> "En préparation";
            case SHIPPED -> "Expédiée";
            case DELIVERED -> "Livrée";
            case CANCELLED -> "Annulée";
        };
    }
}
