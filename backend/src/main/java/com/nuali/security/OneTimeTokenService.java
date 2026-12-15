package com.nuali.security;

import com.nuali.util.Jetons;
import java.time.Duration;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/** Jetons à usage unique (réinitialisation de mot de passe, validation d'e-mail), stockés hachés dans Redis. */
@Service
@RequiredArgsConstructor
public class OneTimeTokenService {
    private static final String PREFIX = "nuali:ott:";
    private final StringRedisTemplate redis;

    public String creer(String usage, String valeur, Duration ttl) {
        String brut = Jetons.aleatoire();
        redis.opsForValue().set(PREFIX + usage + ":" + Jetons.sha256(brut), valeur, ttl);
        return brut;
    }

    /**
     * Limite la fréquence d'une action (ex. : renvoi d'un e-mail) : vrai si l'action n'a pas déjà eu lieu
     * pendant {@code ttl}. Si Redis est indisponible, l'action est autorisée.
     */
    public boolean premiereFois(String usage, String cle, Duration ttl) {
        try {
            return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(PREFIX + "freq:" + usage + ":" + Jetons.sha256(cle), "1", ttl));
        } catch (RuntimeException e) {
            return true;
        }
    }

    public Optional<String> consommer(String usage, String brut) {
        if (brut == null || brut.isBlank()) {
            return Optional.empty();
        }
        return Optional.ofNullable(redis.opsForValue().getAndDelete(PREFIX + usage + ":" + Jetons.sha256(brut)));
    }
}
