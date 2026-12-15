package com.nuali.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Paramètres applicatifs ({@code app.*}), tous alimentés par des variables d'environnement. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String frontendUrl,
        Cors cors,
        Jwt jwt,
        Cookie cookie,
        Uploads uploads,
        Mail mail,
        Security security,
        BootstrapAdmin bootstrapAdmin,
        boolean demoData,
        Google google) {

    /** Connexion avec Google : identifiant client OAuth (vide = désactivée). */
    public record Google(String clientId) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Jwt(String secret, Duration accessTokenTtl, Duration refreshTokenTtl, String issuer) {}

    public record Cookie(boolean secure) {}

    public record Uploads(String dir) {}

    public record Mail(boolean enabled, String from) {}

    public record Security(int maxLoginAttempts, Duration loginLockDuration) {}

    public record BootstrapAdmin(String email, String password) {}
}
