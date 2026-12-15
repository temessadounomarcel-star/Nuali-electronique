package com.nuali.service;

import com.nuali.config.AppProperties;
import com.nuali.dto.AuthDtos.*;
import com.nuali.entity.Permission;
import com.nuali.entity.Role;
import com.nuali.entity.User;
import com.nuali.enums.LoginSpace;
import com.nuali.exception.AuthException;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.repository.RoleRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.*;
import com.nuali.util.ApresCommit;
import com.nuali.util.MediaUrls;
import com.nuali.util.Textes;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Connexion (espace client ou personnel), inscription avec validation de l'e-mail, renouvellement de session
 * par rotation du jeton, mot de passe oublié, changement de mot de passe et de profil.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {
    static final String USAGE_RESET = "reset";
    static final String USAGE_VERIF = "verif";
    private static final Duration DUREE_RESET = Duration.ofMinutes(30);
    private static final Duration DUREE_VERIF = Duration.ofHours(48);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokens;
    private final OneTimeTokenService oneTimeTokens;
    private final LoginAttemptService tentatives;
    private final PermissionService permissionService;
    private final MailService mailService;
    private final AuditService audit;
    private final AppProperties props;
    private final FileStorageService fichiers;
    private final GoogleTokenVerifier google;
    /** Hachage factice : la vérification prend le même temps que le compte existe ou non. */
    private volatile String hashFactice;

    public record AuthResult(AuthResponse response, String refreshToken) {}

    public AuthResult connecter(LoginRequest r, String ip) {
        String email = Textes.email(r.email());
        // Sans espace précisé : page de connexion unique (client, personnel, livreur…).
        String espace = r.space() == null ? "COMPTE" : r.space().name();
        tentatives.verifierNonBloque(espace, email, ip);
        Optional<User> compte = userRepository.findByEmailIgnoreCase(email);
        boolean ok = verifier(r.password(), compte.map(User::getPasswordHash).orElse(null));
        if (!ok || (r.space() != null && compte.get().isStaff() != (r.space() == LoginSpace.STAFF))) {
            int restantes = tentatives.echec(espace, email, ip);
            throw AuthException.identifiantsInvalides(restantes, tentatives.minutesBlocage());
        }
        User u = compte.get();
        if (!u.isActive()) {
            throw AuthException.interdit("COMPTE_DESACTIVE", "Ce compte est désactivé. Contactez le service client.");
        }
        if (!u.isEmailVerified()) {
            tentatives.succes(espace, email);
            envoyerValidation(u, true);
            throw AuthException.interdit("EMAIL_NON_VERIFIE", "Votre adresse e-mail n'est pas encore validée. "
                    + "Un nouveau lien vient d'être envoyé à " + u.getEmail() + ".");
        }
        tentatives.succes(espace, email);
        u.setLastLoginAt(Instant.now());
        if (u.isStaff()) {
            audit.journaliserPour(u.getId(), u.getEmail(), "CONNEXION_ADMIN", "Rôle " + u.getRole().getCode());
        }
        return emettre(u);
    }

    /**
     * Connexion avec Google, ouverte à tous les comptes (client, personnel, livreur…) : le compte est retrouvé par
     * son e-mail Google ; s'il n'existe pas, un compte client est créé (e-mail déjà vérifié par Google).
     */
    public AuthResult connecterGoogle(String credential) {
        GoogleTokenVerifier.GoogleIdentity g = google.verifier(credential);
        String email = Textes.email(g.email());
        User u = userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            Role client = roleRepository.findByCode(Permissions.ROLE_CUSTOMER)
                    .orElseThrow(() -> new IllegalStateException("Rôle CUSTOMER absent"));
            User n = new User();
            n.setEmail(email);
            n.setFirstName(tronquer(Textes.nettoyer(g.firstName()), 80));
            n.setLastName(tronquer(Textes.nettoyer(g.lastName()), 80));
            // Mot de passe aléatoire inconnu : le client peut en définir un via « Mot de passe oublié ».
            n.setPasswordHash(passwordEncoder.encode(java.util.UUID.randomUUID() + "-" + java.util.UUID.randomUUID()));
            n.setRole(client);
            n.setEmailVerified(true);
            User cree = userRepository.save(n);
            audit.journaliserPour(cree.getId(), cree.getEmail(), "INSCRIPTION_GOOGLE", null);
            return cree;
        });
        if (!u.isActive()) {
            throw AuthException.interdit("COMPTE_DESACTIVE", "Ce compte est désactivé. Contactez le service client.");
        }
        u.setEmailVerified(true);
        u.setLastLoginAt(Instant.now());
        if (u.isStaff()) {
            audit.journaliserPour(u.getId(), u.getEmail(), "CONNEXION_ADMIN", "Google, rôle " + u.getRole().getCode());
        }
        return emettre(u);
    }

    public GoogleConfig configGoogle() {
        return new GoogleConfig(google.clientId());
    }

    private static String tronquer(String v, int max) {
        if (v == null || v.isBlank()) return "-";
        return v.length() > max ? v.substring(0, max) : v;
    }

    public RegisterResponse inscrire(RegisterRequest r) {
        String email = Textes.email(r.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_UTILISE", "Un compte existe déjà avec cette adresse e-mail.");
        }
        Role client = roleRepository.findByCode(Permissions.ROLE_CUSTOMER)
                .orElseThrow(() -> new IllegalStateException("Rôle CUSTOMER absent"));
        User u = new User();
        u.setEmail(email);
        u.setFirstName(Textes.nettoyer(r.firstName()));
        u.setLastName(Textes.nettoyer(r.lastName()));
        u.setPhone(Textes.telephone(r.phone()));
        u.setPasswordHash(passwordEncoder.encode(r.password()));
        u.setRole(client);
        u.setEmailVerified(false);
        userRepository.save(u);
        envoyerValidation(u, false);
        return new RegisterResponse(email, "Compte créé. Cliquez sur le lien envoyé à " + email + " pour l'activer.");
    }

    public AuthResult verifierEmail(String jeton) {
        Long id = oneTimeTokens.consommer(USAGE_VERIF, jeton).map(Long::valueOf)
                .orElseThrow(() -> new BusinessException("LIEN_INVALIDE", "Ce lien de validation est invalide ou a expiré."));
        User u = userRepository.findById(id).orElseThrow(() -> new BusinessException("LIEN_INVALIDE", "Compte introuvable."));
        u.setEmailVerified(true);
        u.setLastLoginAt(Instant.now());
        audit.journaliserPour(u.getId(), u.getEmail(), "EMAIL_VALIDE", null);
        return emettre(u);
    }

    public void renvoyerValidation(String email) {
        userRepository.findByEmailIgnoreCase(Textes.email(email)).filter(u -> !u.isEmailVerified())
                .ifPresent(u -> envoyerValidation(u, true));
    }

    private void envoyerValidation(User u, boolean limiter) {
        if (limiter && !oneTimeTokens.premiereFois("verif", u.getEmail(), Duration.ofMinutes(2))) {
            return;
        }
        String jeton = oneTimeTokens.creer(USAGE_VERIF, String.valueOf(u.getId()), DUREE_VERIF);
        String lien = UriComponentsBuilder.fromUriString(props.frontendUrl()).path("/verifier-email")
                .queryParam("token", jeton).build().toUriString();
        String html = """
                <p>Bonjour %s,</p>
                <p>Bienvenue chez NUALI ELECTRONIQUE ! Confirmez votre adresse e-mail pour activer votre compte :</p>
                <p><a href="%s" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Activer mon compte</a></p>
                <p style="color:#64748b;font-size:13px">Ce lien est valable 48 heures.</p>""".formatted(
                HtmlUtils.htmlEscape(u.getFirstName()), lien);
        String email = u.getEmail();
        ApresCommit.executer(() -> mailService.envoyer(email, "Activez votre compte NUALI ELECTRONIQUE", html));
    }

    public AuthResult renouveler(String jeton) {
        Long id = refreshTokens.consommer(jeton).orElseThrow(AuthException::sessionExpiree);
        User u = userRepository.findById(id).filter(User::isActive).orElseThrow(AuthException::sessionExpiree);
        return emettre(u);
    }

    public void deconnecter(String jeton) {
        refreshTokens.revoquer(jeton);
    }

    @Transactional(readOnly = true)
    public AuthUser utilisateur(AuthPrincipal p) {
        return dto(userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree));
    }

    /** Réponse identique que le compte existe ou non (pas d'énumération des comptes). */
    public void motDePasseOublie(String email, String ip) {
        String e = Textes.email(email);
        if (!oneTimeTokens.premiereFois("reset-ip", ip, Duration.ofSeconds(20))) {
            return;
        }
        userRepository.findByEmailIgnoreCase(e).filter(User::isActive).ifPresent(u -> {
            if (!oneTimeTokens.premiereFois("reset", u.getEmail(), Duration.ofMinutes(2))) {
                return;
            }
            String jeton = oneTimeTokens.creer(USAGE_RESET, String.valueOf(u.getId()), DUREE_RESET);
            String lien = UriComponentsBuilder.fromUriString(props.frontendUrl())
                    .path(u.isStaff() ? "/admin/reinitialiser-mot-de-passe" : "/reinitialiser-mot-de-passe")
                    .queryParam("token", jeton).build().toUriString();
            String html = """
                    <p>Bonjour %s,</p>
                    <p>Vous avez demandé à réinitialiser votre mot de passe :</p>
                    <p><a href="%s" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Choisir un nouveau mot de passe</a></p>
                    <p style="color:#64748b;font-size:13px">Ce lien est valable 30 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>"""
                    .formatted(HtmlUtils.htmlEscape(u.getFirstName()), lien);
            String dest = u.getEmail();
            ApresCommit.executer(() -> mailService.envoyer(dest, "Réinitialisation de votre mot de passe", html));
        });
    }

    public void reinitialiser(ResetPasswordRequest r) {
        Long id = oneTimeTokens.consommer(USAGE_RESET, r.token()).map(Long::valueOf)
                .orElseThrow(() -> new BusinessException("LIEN_INVALIDE", "Ce lien est invalide ou a expiré. Refaites une demande."));
        User u = userRepository.findById(id).orElseThrow(() -> new BusinessException("LIEN_INVALIDE", "Compte introuvable."));
        u.setPasswordHash(passwordEncoder.encode(r.password()));
        // L'accès à la boîte mail prouve la propriété de l'adresse.
        u.setEmailVerified(true);
        refreshTokens.revoquerTout(u.getId());
        audit.journaliserPour(u.getId(), u.getEmail(), "MOT_DE_PASSE_REINITIALISE", null);
    }

    public void changerMotDePasse(AuthPrincipal p, ChangePasswordRequest r) {
        User u = userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree);
        if (!passwordEncoder.matches(r.currentPassword(), u.getPasswordHash())) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "MOT_DE_PASSE_INCORRECT", "Le mot de passe actuel est incorrect.");
        }
        u.setPasswordHash(passwordEncoder.encode(r.newPassword()));
        refreshTokens.revoquerTout(u.getId());
        audit.journaliserPour(u.getId(), u.getEmail(), "MOT_DE_PASSE_CHANGE", null);
    }

    /** Nouveau jeton après changement de mot de passe (les autres sessions ont été fermées). */
    public AuthResult nouvelleSession(AuthPrincipal p) {
        return emettre(userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree));
    }

    public AuthUser modifierProfil(AuthPrincipal p, ProfileRequest r) {
        User u = userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree);
        u.setFirstName(Textes.nettoyer(r.firstName()));
        u.setLastName(Textes.nettoyer(r.lastName()));
        u.setPhone(Textes.telephone(r.phone()));
        return dto(u);
    }

    /** Remplace la photo de profil ; l'ancienne est effacée une fois la modification validée. */
    public AuthUser changerAvatar(AuthPrincipal p, MultipartFile fichier) {
        User u = userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree);
        String ancien = u.getAvatar();
        String nom = fichiers.enregistrerImage(fichier, MediaUrls.AVATARS);
        u.setAvatar(nom);
        try {
            userRepository.saveAndFlush(u);
        } catch (RuntimeException e) {
            fichiers.supprimer(MediaUrls.AVATARS, nom);
            throw e;
        }
        if (ancien != null) {
            ApresCommit.executer(() -> fichiers.supprimer(MediaUrls.AVATARS, ancien));
        }
        return dto(u);
    }

    public AuthUser supprimerAvatar(AuthPrincipal p) {
        User u = userRepository.findById(p.id()).orElseThrow(AuthException::sessionExpiree);
        String ancien = u.getAvatar();
        if (ancien != null) {
            u.setAvatar(null);
            userRepository.flush();
            ApresCommit.executer(() -> fichiers.supprimer(MediaUrls.AVATARS, ancien));
        }
        return dto(u);
    }

    private AuthResult emettre(User u) {
        AuthPrincipal p = new AuthPrincipal(u.getId(), u.getEmail(), u.getRole().getCode(), u.isStaff());
        return new AuthResult(new AuthResponse(jwtService.generer(p), jwtService.dureeAccesSecondes(), dto(u)),
                refreshTokens.creer(u.getId()));
    }

    AuthUser dto(User u) {
        List<String> perms = u.isStaff() ? permissionService.permissions(u.getRole().getCode()).stream().sorted().toList() : List.of();
        Role role = u.getRole();
        List<PermissionInfo> details = u.isStaff()
                ? role.getPermissions().stream().sorted(Comparator.comparing(Permission::getGroupName)
                        .thenComparing(Permission::getName))
                        .map(x -> new PermissionInfo(x.getCode(), x.getName(), x.getGroupName())).toList()
                : List.of();
        return new AuthUser(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(),
                MediaUrls.url(MediaUrls.AVATARS, u.getAvatar()), role.getCode(), role.getName(),
                u.isStaff() ? role.getDescription() : null, u.isStaff(), perms, details, u.getCreatedAt(), u.getLastLoginAt());
    }

    private boolean verifier(String brut, String hash) {
        if (hash == null) {
            passwordEncoder.matches(brut, hashFactice());
            return false;
        }
        return passwordEncoder.matches(brut, hash);
    }

    private String hashFactice() {
        if (hashFactice == null) {
            hashFactice = passwordEncoder.encode("mot-de-passe-factice-" + System.nanoTime());
        }
        return hashFactice;
    }
}
