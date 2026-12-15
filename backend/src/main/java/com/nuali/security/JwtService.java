package com.nuali.security;

import com.nuali.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/** Jetons d'accès JWT signés HS256, de courte durée. Le secret provient exclusivement de l'environnement. */
@Service
public class JwtService {
    private final SecretKey key;
    private final AppProperties.Jwt config;

    public JwtService(AppProperties props) {
        this.config = props.jwt();
        String secret = config.secret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET doit être défini et contenir au moins 32 caractères.");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generer(AuthPrincipal principal) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(principal.id()))
                .issuer(config.issuer())
                .claim("email", principal.email())
                .claim("role", principal.role())
                .claim("staff", principal.staff())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(config.accessTokenTtl())))
                .signWith(key)
                .compact();
    }

    /** @throws JwtException si le jeton est invalide ou expiré */
    public AuthPrincipal valider(String token) {
        Claims c = Jwts.parser().verifyWith(key).requireIssuer(config.issuer()).build()
                .parseSignedClaims(token).getPayload();
        return new AuthPrincipal(Long.valueOf(c.getSubject()), c.get("email", String.class),
                c.get("role", String.class), Boolean.TRUE.equals(c.get("staff", Boolean.class)));
    }

    public long dureeAccesSecondes() {
        return config.accessTokenTtl().toSeconds();
    }
}
