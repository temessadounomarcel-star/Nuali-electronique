package com.nuali.enums;

import static com.nuali.enums.OrderStatus.*;
import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class OrderStatusTest {
    @Test
    void cycleNominal() {
        assertThat(PENDING.peutPasserA(CONFIRMED)).isTrue();
        assertThat(CONFIRMED.peutPasserA(PREPARING)).isTrue();
        assertThat(PREPARING.peutPasserA(SHIPPED)).isTrue();
        assertThat(SHIPPED.peutPasserA(DELIVERED)).isTrue();
    }

    @Test
    void transitionsInterdites() {
        assertThat(PENDING.peutPasserA(DELIVERED)).isFalse();
        assertThat(PENDING.peutPasserA(SHIPPED)).isFalse();
        assertThat(SHIPPED.peutPasserA(PENDING)).isFalse();
        assertThat(DELIVERED.suivants()).isEmpty();
        assertThat(CANCELLED.suivants()).isEmpty();
    }

    @Test
    void annulationPossibleAvantLivraison() {
        for (OrderStatus s : new OrderStatus[] {PENDING, CONFIRMED, PREPARING, SHIPPED}) {
            assertThat(s.peutPasserA(CANCELLED)).as(s.name()).isTrue();
        }
        assertThat(DELIVERED.peutPasserA(CANCELLED)).isFalse();
    }

    @Test
    void libellesEnFrancais() {
        for (OrderStatus s : values()) {
            assertThat(s.libelle()).isNotBlank();
        }
    }
}
