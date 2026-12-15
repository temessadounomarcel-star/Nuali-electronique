package com.nuali.security;

import com.nuali.config.AppProperties;
import com.nuali.exception.AuthException;
import com.nuali.util.Jetons;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * Limitation des tentatives de connexion dans Redis, par compte et par adresse IP.
 * Au 5e échec (AUTH_MAX_LOGIN_ATTEMPTS), le compte est bloqué pendant toute la durée AUTH_LOGIN_LOCK_DURATION
 * (10 minutes par défaut), comptée à partir de ce dernier échec. Une connexion réussie remet le compteur à zéro.
 * En cas d'indisponibilité de Redis, la limitation est ignorée (journalisée) pour ne pas bloquer les connexions.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LoginAttemptService {
    private static final String PREFIX = "nuali:login-fail:";
    private final StringRedisTemplate redis;
    private final AppProperties props;

    public void verifierNonBloque(String espace, String email, String ip) {
        int max = props.security().maxLoginAttempts();
        String compte = cleCompte(espace, email);
        String parIp = cleIp(ip);
        if (compteur(compte) >= max) {
            throw AuthException.tropDeTentatives(minutesRestantes(compte));
        }
        if (compteur(parIp) >= max * 4L) {
            throw AuthException.tropDeTentatives(minutesRestantes(parIp));
        }
    }

    /** Enregistre un échec et renvoie le nombre de tentatives encore permises avant le blocage. */
    public int echec(String espace, String email, String ip) {
        int max = props.security().maxLoginAttempts();
        long n = incrementer(cleCompte(espace, email), max);
        incrementer(cleIp(ip), max * 4L);
        return (int) Math.max(0, max - n);
    }

    public void succes(String espace, String email) {
        try {
            redis.delete(cleCompte(espace, email));
        } catch (RuntimeException e) {
            log.warn("Redis indisponible (réinitialisation du compteur de connexion) : {}", e.getMessage());
        }
    }

    private long compteur(String cle) {
        try {
            String v = redis.opsForValue().get(cle);
            return v == null ? 0 : Long.parseLong(v);
        } catch (RuntimeException e) {
            log.warn("Redis indisponible (lecture du compteur de connexion) : {}", e.getMessage());
            return 0;
        }
    }

    private long incrementer(String cle, long seuil) {
        try {
            Long n = redis.opsForValue().increment(cle);
            // Fenêtre d'observation au premier échec ; au seuil, blocage complet à partir de maintenant.
            if (n != null && (n == 1 || n >= seuil)) {
                redis.expire(cle, dureeBlocage());
            }
            return n == null ? 0 : n;
        } catch (RuntimeException e) {
            log.warn("Redis indisponible (incrément du compteur de connexion) : {}", e.getMessage());
            return 0;
        }
    }

    private long minutesRestantes(String cle) {
        try {
            Long s = redis.getExpire(cle, TimeUnit.SECONDS);
            if (s != null && s > 0) {
                return Math.max(1, (s + 59) / 60);
            }
        } catch (RuntimeException e) {
            log.warn("Redis indisponible (durée de blocage) : {}", e.getMessage());
        }
        return Math.max(1, dureeBlocage().toMinutes());
    }

    private String cleCompte(String espace, String email) {
        return PREFIX + "compte:" + espace + ":" + Jetons.sha256(email == null ? "" : email.toLowerCase());
    }

    private String cleIp(String ip) {
        return PREFIX + "ip:" + ip;
    }

    public long minutesBlocage() {
        return Math.max(1, dureeBlocage().toMinutes());
    }

    Duration dureeBlocage() {
        return props.security().loginLockDuration();
    }
}
