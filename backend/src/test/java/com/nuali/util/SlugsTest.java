package com.nuali.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Set;
import org.junit.jupiter.api.Test;

class SlugsTest {
    @Test
    void normaliseAccentsEtSeparateurs() {
        assertThat(Slugs.slugifier("Écouteurs sans fil — Édition 2026 !")).isEqualTo("ecouteurs-sans-fil-edition-2026");
        assertThat(Slugs.slugifier("  USB-C / Thunderbolt  ")).isEqualTo("usb-c-thunderbolt");
        assertThat(Slugs.slugifier("***")).isEqualTo("element");
        assertThat(Slugs.slugifier(null)).isEmpty();
    }

    @Test
    void limiteLaLongueur() {
        assertThat(Slugs.slugifier("a".repeat(300))).hasSize(150);
    }

    @Test
    void ajouteUnSuffixeSiPris() {
        Set<String> pris = Set.of("casque", "casque-2");
        assertThat(Slugs.unique("Casque", pris::contains)).isEqualTo("casque-3");
        assertThat(Slugs.unique("Clavier", pris::contains)).isEqualTo("clavier");
    }
}
