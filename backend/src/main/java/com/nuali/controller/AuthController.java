package com.nuali.controller;

import com.nuali.dto.AuthDtos.*;
import com.nuali.exception.AuthException;
import com.nuali.security.CurrentUser;
import com.nuali.security.RefreshCookies;
import com.nuali.service.AuthService;
import com.nuali.service.AuthService.AuthResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Tag(name = "Authentification")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final RefreshCookies cookies;

    @Operation(summary = "Connexion à l'espace client (CUSTOMER) ou à l'administration (STAFF)")
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest http, HttpServletResponse response) {
        return repondre(authService.connecter(r, http.getRemoteAddr()), response);
    }

    @Operation(summary = "Connexion avec Google (tous les comptes ; crée un compte client si l'e-mail est inconnu)")
    @PostMapping("/google")
    public AuthResponse google(@Valid @RequestBody GoogleLoginRequest r, HttpServletResponse response) {
        return repondre(authService.connecterGoogle(r.credential()), response);
    }

    @Operation(summary = "Identifiant client Google (null si la connexion Google est désactivée)")
    @GetMapping("/google/config")
    public GoogleConfig googleConfig() {
        return authService.configGoogle();
    }

    @Operation(summary = "Création d'un compte client : envoie un lien de validation de l'e-mail")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(@Valid @RequestBody RegisterRequest r) {
        return authService.inscrire(r);
    }

    @Operation(summary = "Validation de l'e-mail (lien reçu) puis ouverture de la session")
    @PostMapping("/email/verify")
    public AuthResponse verify(@Valid @RequestBody TokenRequest r, HttpServletResponse response) {
        return repondre(authService.verifierEmail(r.token()), response);
    }

    @Operation(summary = "Renvoi du lien de validation (réponse identique que le compte existe ou non)")
    @PostMapping("/email/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void resend(@Valid @RequestBody EmailRequest r) {
        authService.renvoyerValidation(r.email());
    }

    @Operation(summary = "Renouvelle le jeton d'accès à partir du cookie HttpOnly (rotation du cookie)")
    @PostMapping("/refresh")
    public AuthResponse refresh(@CookieValue(name = RefreshCookies.NOM, required = false) String jeton,
                                @RequestHeader(name = RefreshCookies.ENTETE_CLIENT, required = false) String client,
                                HttpServletResponse response) {
        if (client == null || client.isBlank()) {
            throw AuthException.interdit("ENTETE_MANQUANT", "Requête de renouvellement refusée.");
        }
        if (jeton == null || jeton.isBlank()) {
            throw AuthException.sessionExpiree();
        }
        try {
            return repondre(authService.renouveler(jeton), response);
        } catch (AuthException e) {
            cookies.effacer(response);
            throw e;
        }
    }

    @Operation(summary = "Déconnexion : révoque le jeton de renouvellement et efface le cookie")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@CookieValue(name = RefreshCookies.NOM, required = false) String jeton, HttpServletResponse response) {
        if (jeton != null && !jeton.isBlank()) {
            authService.deconnecter(jeton);
        }
        cookies.effacer(response);
    }

    @Operation(summary = "Utilisateur connecté (avec ses permissions s'il fait partie du personnel)")
    @GetMapping("/me")
    public AuthUser me() {
        return authService.utilisateur(CurrentUser.require());
    }

    @Operation(summary = "Modification du profil (nom, prénom, téléphone)")
    @PutMapping("/profile")
    public AuthUser profile(@Valid @RequestBody ProfileRequest r) {
        return authService.modifierProfil(CurrentUser.require(), r);
    }

    @Operation(summary = "Photo de profil (JPEG, PNG, WebP ou GIF, 5 Mo maximum)")
    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AuthUser avatar(@RequestPart("file") MultipartFile file) {
        return authService.changerAvatar(CurrentUser.require(), file);
    }

    @DeleteMapping("/avatar")
    public AuthUser deleteAvatar() {
        return authService.supprimerAvatar(CurrentUser.require());
    }

    @Operation(summary = "Changement de mot de passe : ferme les autres sessions et renvoie une nouvelle session")
    @PutMapping("/password")
    public AuthResponse password(@Valid @RequestBody ChangePasswordRequest r, HttpServletResponse response) {
        authService.changerMotDePasse(CurrentUser.require(), r);
        return repondre(authService.nouvelleSession(CurrentUser.require()), response);
    }

    @Operation(summary = "Mot de passe oublié (réponse identique que le compte existe ou non)")
    @PostMapping("/password/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgot(@Valid @RequestBody EmailRequest r, HttpServletRequest http) {
        authService.motDePasseOublie(r.email(), http.getRemoteAddr());
    }

    @Operation(summary = "Réinitialisation du mot de passe avec le jeton reçu par e-mail")
    @PostMapping("/password/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@Valid @RequestBody ResetPasswordRequest r) {
        authService.reinitialiser(r);
    }

    private AuthResponse repondre(AuthResult resultat, HttpServletResponse response) {
        cookies.ecrire(response, resultat.refreshToken());
        return resultat.response();
    }
}
