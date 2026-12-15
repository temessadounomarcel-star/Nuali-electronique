package com.nuali.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.nuali.dto.CartDtos.CartItemRequest;
import com.nuali.enums.AttributeType;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RegleMetierTest {
    @Test
    void panierFusionneLesLignesEtIgnoreLesInvalides() {
        List<CartItemRequest> items = Arrays.asList(new CartItemRequest(1L, 2), new CartItemRequest(2L, 1),
                new CartItemRequest(1L, 3), new CartItemRequest(3L, 0), new CartItemRequest(null, 4), null);
        Map<Long, Integer> m = CartService.fusionner(items);
        assertThat(m).containsExactly(Map.entry(1L, 5), Map.entry(2L, 1));
    }

    @Test
    void etatDeStock() {
        assertThat(StockService.statut(0, 5)).isEqualTo("OUT");
        assertThat(StockService.statut(5, 5)).isEqualTo("LOW");
        assertThat(StockService.statut(6, 5)).isEqualTo("OK");
    }

    @Test
    void libelleDesCaracteristiques() {
        assertThat(CatalogService.libelle(AttributeType.BOOLEAN, null, "true")).isEqualTo("Oui");
        assertThat(CatalogService.libelle(AttributeType.BOOLEAN, null, "false")).isEqualTo("Non");
        assertThat(CatalogService.libelle(AttributeType.NUMBER, "h", "30")).isEqualTo("30 h");
        assertThat(CatalogService.libelle(AttributeType.TEXT, "h", "30 h")).isEqualTo("30 h");
    }
}
