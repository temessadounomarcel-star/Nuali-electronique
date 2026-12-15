package com.nuali.security;

import com.nuali.config.AppProperties;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Cookie du jeton de renouvellement : HttpOnly (inaccessible au JavaScript), SameSite=Strict,
 * Secure en production et limité au chemin /api/auth.
 */
@Component
@RequiredArgsConstructor
public class RefreshCookies {
    public static final String NOM = "nuali_refresh";
    public static final String CHEMIN = "/api/auth";
    /** En-tête exigé sur /refresh : un formulaire inter-sites ne peut pas l'ajouter (défense CSRF supplémentaire). */
    public static final String ENTETE_CLIENT = "X-Nuali-Client";

    private final AppProperties props;

    public void ecrire(HttpServletResponse response, String jeton) {
        response.addHeader(HttpHeaders.SET_COOKIE, construire(jeton, props.jwt().refreshTokenTtl()).toString());
    }

    public void effacer(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, construire("", Duration.ZERO).toString());
    }

    private ResponseCookie construire(String valeur, Duration duree) {
        return ResponseCookie.from(NOM, valeur)
                .httpOnly(true)
                .secure(props.cookie().secure())
                .sameSite("Strict")
                .path(CHEMIN)
                .maxAge(duree)
                .build();
    }
}
