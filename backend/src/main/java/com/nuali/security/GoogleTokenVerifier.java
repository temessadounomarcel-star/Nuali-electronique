package com.nuali.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.nuali.config.AppProperties;
import com.nuali.exception.AuthException;
import java.time.Duration;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Vérifie un jeton d'identité Google auprès de Google (signature, expiration) puis contrôle qu'il a été émis
 * pour notre identifiant client et que l'e-mail est vérifié.
 */
@Slf4j
@Component
public class GoogleTokenVerifier {
    private static final String TOKENINFO = "https://oauth2.googleapis.com/tokeninfo";

    private final AppProperties props;
    private final RestClient http;

    public GoogleTokenVerifier(AppProperties props) {
        this.props = props;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(5));
        f.setReadTimeout(Duration.ofSeconds(8));
        this.http = RestClient.builder().requestFactory(f).build();
    }

    public record GoogleIdentity(String email, String firstName, String lastName) {}

    public String clientId() {
        String id = props.google() == null ? null : props.google().clientId();
        return id == null || id.isBlank() ? null : id.trim();
    }

    public GoogleIdentity verifier(String credential) {
        String clientId = clientId();
        if (clientId == null) {
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "GOOGLE_DESACTIVE",
                    "La connexion avec Google n'est pas activée.");
        }
        JsonNode t;
        try {
            t = http.get().uri(TOKENINFO + "?id_token={t}", credential).retrieve().body(JsonNode.class);
        } catch (RestClientException e) {
            log.info("Jeton Google refusé : {}", e.getMessage());
            throw invalide();
        }
        if (t == null) throw invalide();
        String iss = t.path("iss").asText("");
        boolean emetteurOk = iss.equals("accounts.google.com") || iss.equals("https://accounts.google.com");
        boolean expire = t.path("exp").asLong(0) < Instant.now().getEpochSecond();
        boolean verifie = "true".equalsIgnoreCase(t.path("email_verified").asText(""));
        String email = t.path("email").asText("");
        if (!clientId.equals(t.path("aud").asText("")) || !emetteurOk || expire || !verifie || email.isBlank()) {
            throw invalide();
        }
        String prenom = t.path("given_name").asText("");
        String nom = t.path("family_name").asText("");
        if (prenom.isBlank()) prenom = t.path("name").asText(email.substring(0, email.indexOf('@')));
        return new GoogleIdentity(email, prenom, nom.isBlank() ? "-" : nom);
    }

    private static AuthException invalide() {
        return new AuthException(HttpStatus.UNAUTHORIZED, "GOOGLE_INVALIDE",
                "Connexion avec Google impossible. Réessayez.");
    }
}
