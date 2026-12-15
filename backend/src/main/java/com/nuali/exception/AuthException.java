package com.nuali.exception;

import org.springframework.http.HttpStatus;

public class AuthException extends ApiException {
    public AuthException(HttpStatus status, String code, String message) {
        super(status, code, message);
    }

    public static AuthException identifiantsInvalides(int restantes, long minutes) {
        String suite = restantes > 0
                ? " Il vous reste " + restantes + " tentative" + (restantes > 1 ? "s" : "") + " avant un blocage de " + minutes + " min."
                : " Compte bloqué pendant " + minutes + " min.";
        return new AuthException(HttpStatus.UNAUTHORIZED, "IDENTIFIANTS_INVALIDES", "E-mail ou mot de passe incorrect." + suite);
    }

    public static AuthException tropDeTentatives(long minutes) {
        return new AuthException(HttpStatus.TOO_MANY_REQUESTS, "TROP_DE_TENTATIVES",
                "Trop de tentatives de connexion. Réessayez dans " + minutes + " min.");
    }

    public static AuthException sessionExpiree() {
        return new AuthException(HttpStatus.UNAUTHORIZED, "SESSION_EXPIREE", "Votre session a expiré, veuillez vous reconnecter.");
    }

    public static AuthException interdit(String code, String message) {
        return new AuthException(HttpStatus.FORBIDDEN, code, message);
    }
}
