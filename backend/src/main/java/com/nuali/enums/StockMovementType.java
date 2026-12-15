package com.nuali.enums;

/**
 * IN : entrée (réception fournisseur) ; OUT : sortie (casse, usage interne) ; ADJUSTMENT : inventaire (quantité fixée) ;
 * SALE : commande passée ; RETURN : stock restitué (commande annulée).
 */
public enum StockMovementType { IN, OUT, ADJUSTMENT, SALE, RETURN }
