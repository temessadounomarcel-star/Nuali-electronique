package com.nuali.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class JetonsTest {
    @Test
    void codeDeSuiviImprevisible() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 500; i++) {
            String c = Jetons.codeSuivi();
            assertThat(c).matches("NE-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}");
            codes.add(c);
        }
        assertThat(codes).hasSize(500);
    }

    @Test
    void empreinteStable() {
        assertThat(Jetons.sha256("abc")).isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        assertThat(Jetons.aleatoire()).isNotEqualTo(Jetons.aleatoire());
    }
}
