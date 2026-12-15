package com.nuali.security;

import com.nuali.config.AppProperties;
import com.nuali.util.Jetons;
import java.time.Duration;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * Jetons de renouvellement opaques stockés dans Redis (seul leur SHA-256 est conservé), associés à l'identifiant
 * de l'utilisateur. Rotation à chaque utilisation : un jeton ne sert qu'une fois.
 */
@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private static final String PREFIX = "nuali:refresh:";
    private static final String USER_PREFIX = "nuali:refresh-user:";
    private final StringRedisTemplate redis;
    private final AppProperties props;

    public String creer(Long userId) {
        String brut = Jetons.aleatoire();
        String hash = Jetons.sha256(brut);
        Duration ttl = props.jwt().refreshTokenTtl();
        redis.opsForValue().set(PREFIX + hash, String.valueOf(userId), ttl);
        String userKey = USER_PREFIX + userId;
        redis.opsForSet().add(userKey, hash);
        redis.expire(userKey, ttl);
        return brut;
    }

    /** Consomme le jeton (usage unique) et renvoie l'identifiant de l'utilisateur. */
    public Optional<Long> consommer(String brut) {
        if (brut == null || brut.isBlank()) {
            return Optional.empty();
        }
        String hash = Jetons.sha256(brut);
        String valeur = redis.opsForValue().getAndDelete(PREFIX + hash);
        if (valeur == null) {
            return Optional.empty();
        }
        redis.opsForSet().remove(USER_PREFIX + valeur, hash);
        return Optional.of(Long.valueOf(valeur));
    }

    public void revoquer(String brut) {
        consommer(brut);
    }

    /** Ferme toutes les sessions d'un utilisateur (mot de passe changé, compte désactivé ou supprimé). */
    public void revoquerTout(Long userId) {
        String userKey = USER_PREFIX + userId;
        Set<String> hashes = redis.opsForSet().members(userKey);
        if (hashes != null) {
            hashes.forEach(h -> redis.delete(PREFIX + h));
        }
        redis.delete(userKey);
    }
}
