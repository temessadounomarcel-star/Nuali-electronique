package com.nuali.dto;

import com.nuali.enums.LoginSpace;
import com.nuali.validation.MotDePasseFort;
import com.nuali.validation.Telephone;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "L'e-mail est obligatoire.") @Email(message = "E-mail invalide.") @Size(max = 190) String email,
            @NotBlank(message = "Le mot de passe est obligatoire.") @Size(max = 100) String password,
            LoginSpace space) {}

    /** Jeton d'identité Google (« credential » renvoyé par Google Identity Services). */
    public record GoogleLoginRequest(@NotBlank @Size(max = 4096) String credential) {}

    public record GoogleConfig(String clientId) {}

    public record RegisterRequest(
            @NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80) String firstName,
            @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80) String lastName,
            @NotBlank(message = "L'e-mail est obligatoire.") @Email(message = "E-mail invalide.") @Size(max = 190) String email,
            @Telephone String phone,
            @NotBlank(message = "Le mot de passe est obligatoire.") @MotDePasseFort String password) {}

    public record RegisterResponse(String email, String message) {}

    /**
     * Utilisateur connecté. roleDescription et permissionDetails expliquent au personnel ce que son rôle permet
     * (vides pour un client).
     */
    public record AuthUser(Long id, String email, String firstName, String lastName, String phone, String avatar,
                           String role, String roleName, String roleDescription, boolean staff, List<String> permissions,
                           List<PermissionInfo> permissionDetails, Instant createdAt, Instant lastLoginAt) {}

    public record PermissionInfo(String code, String name, String group) {}

    public record AuthResponse(String accessToken, long expiresIn, AuthUser user) {}

    public record TokenRequest(@NotBlank @Size(max = 200) String token) {}

    public record EmailRequest(@NotBlank @Email @Size(max = 190) String email) {}

    public record ResetPasswordRequest(@NotBlank @Size(max = 200) String token,
                                       @NotBlank(message = "Le mot de passe est obligatoire.") @MotDePasseFort String password) {}

    public record ChangePasswordRequest(@NotBlank(message = "Saisissez votre mot de passe actuel.") @Size(max = 100) String currentPassword,
                                        @NotBlank(message = "Le nouveau mot de passe est obligatoire.") @MotDePasseFort String newPassword) {}

    public record ProfileRequest(@NotBlank(message = "Le prénom est obligatoire.") @Size(max = 80) String firstName,
                                 @NotBlank(message = "Le nom est obligatoire.") @Size(max = 80) String lastName,
                                 @Telephone String phone) {}
}
