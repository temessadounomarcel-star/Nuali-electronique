package com.nuali.service;

import com.nuali.dto.AdminDtos.*;
import com.nuali.entity.Permission;
import com.nuali.entity.Role;
import com.nuali.entity.User;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.PermissionRepository;
import com.nuali.repository.RoleRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.CurrentUser;
import com.nuali.security.PermissionService;
import com.nuali.security.Permissions;
import com.nuali.security.RefreshTokenService;
import com.nuali.util.ApresCommit;
import com.nuali.util.Slugs;
import com.nuali.util.MediaUrls;
import com.nuali.util.Textes;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Comptes du personnel, rôles et permissions. Garde-fous : on ne peut ni se désactiver, ni se supprimer, ni retirer
 * le dernier super administrateur actif ; les permissions du rôle Super administrateur ne sont pas modifiables.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class StaffAdminService {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final PermissionService permissionService;
    private final RefreshTokenService refreshTokens;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;
    private final FileStorageService fichiers;

    // ------------------------------------------------------------------ Personnel

    @Transactional(readOnly = true)
    public List<StaffDto> personnel() {
        return userRepository.personnel().stream().map(StaffAdminService::dto).toList();
    }

    public StaffDto creer(StaffCreateRequest r) {
        String email = Textes.email(r.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_UTILISE", "Un compte existe déjà avec cette adresse e-mail.");
        }
        User u = new User();
        u.setEmail(email);
        u.setFirstName(Textes.nettoyer(r.firstName()));
        u.setLastName(Textes.nettoyer(r.lastName()));
        u.setPhone(Textes.telephone(r.phone()));
        u.setRole(rolePersonnel(r.roleId()));
        u.setPasswordHash(passwordEncoder.encode(r.password()));
        u.setEmailVerified(true);
        userRepository.save(u);
        audit.journaliser("PERSONNEL_CREE", "user", u.getId(), email + " — " + u.getRole().getName());
        return dto(u);
    }

    public StaffDto modifier(Long id, StaffUpdateRequest r) {
        User u = membre(id);
        boolean soiMeme = CurrentUser.optional().map(p -> p.id().equals(id)).orElse(false);
        Role role = rolePersonnel(r.roleId());
        boolean perdSuperAdmin = Permissions.ROLE_SUPER_ADMIN.equals(u.getRole().getCode())
                && (!Permissions.ROLE_SUPER_ADMIN.equals(role.getCode()) || !r.active());
        if (perdSuperAdmin && u.isActive() && userRepository.countByRoleCodeAndActiveTrue(Permissions.ROLE_SUPER_ADMIN) <= 1) {
            throw new BusinessException("DERNIER_SUPER_ADMIN", "Il doit rester au moins un super administrateur actif.");
        }
        if (soiMeme && (!r.active() || !role.getId().equals(u.getRole().getId()))) {
            throw new BusinessException("MODIFICATION_SOI_MEME", "Vous ne pouvez ni désactiver votre compte ni changer votre propre rôle.");
        }
        String avant = u.getRole().getName();
        u.setFirstName(Textes.nettoyer(r.firstName()));
        u.setLastName(Textes.nettoyer(r.lastName()));
        u.setPhone(Textes.telephone(r.phone()));
        boolean changementAcces = !role.getId().equals(u.getRole().getId()) || u.isActive() != r.active();
        u.setRole(role);
        u.setActive(r.active());
        if (r.newPassword() != null && !r.newPassword().isBlank()) {
            u.setPasswordHash(passwordEncoder.encode(r.newPassword()));
            changementAcces = true;
        }
        if (changementAcces) {
            Long uid = u.getId();
            ApresCommit.executer(() -> refreshTokens.revoquerTout(uid));
        }
        audit.journaliser("PERSONNEL_MODIFIE", "user", id, u.getEmail() + " — " + avant + " → " + role.getName()
                + (r.active() ? "" : " (désactivé)") + (r.newPassword() != null && !r.newPassword().isBlank() ? " — mot de passe réinitialisé" : ""));
        return dto(u);
    }

    public void supprimer(Long id) {
        User u = membre(id);
        if (CurrentUser.optional().map(p -> p.id().equals(id)).orElse(false)) {
            throw new BusinessException("SUPPRESSION_SOI_MEME", "Vous ne pouvez pas supprimer votre propre compte.");
        }
        if (Permissions.ROLE_SUPER_ADMIN.equals(u.getRole().getCode()) && u.isActive()
                && userRepository.countByRoleCodeAndActiveTrue(Permissions.ROLE_SUPER_ADMIN) <= 1) {
            throw new BusinessException("DERNIER_SUPER_ADMIN", "Il doit rester au moins un super administrateur actif.");
        }
        String avatar = u.getAvatar();
        userRepository.delete(u);
        refreshTokens.revoquerTout(id);
        if (avatar != null) {
            ApresCommit.executer(() -> fichiers.supprimer(MediaUrls.AVATARS, avatar));
        }
        audit.journaliser("PERSONNEL_SUPPRIME", "user", id, u.getEmail());
    }

    private User membre(Long id) {
        return userRepository.findById(id).filter(User::isStaff).orElseThrow(() -> new NotFoundException("Compte introuvable."));
    }

    private Role rolePersonnel(Long id) {
        return roleRepository.findById(id).filter(Role::isStaff)
                .orElseThrow(() -> new BusinessException("ROLE_INVALIDE", "Rôle du personnel introuvable."));
    }

    static StaffDto dto(User u) {
        return new StaffDto(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(),
                MediaUrls.url(MediaUrls.AVATARS, u.getAvatar()), u.getRole().getId(),
                u.getRole().getCode(), u.getRole().getName(), u.isActive(), u.getLastLoginAt(), u.getCreatedAt());
    }

    // ------------------------------------------------------------------ Rôles et permissions

    @Transactional(readOnly = true)
    public List<PermissionDto> permissions() {
        return permissionRepository.findAllByOrderByGroupNameAscIdAsc().stream()
                .map(p -> new PermissionDto(p.getCode(), p.getName(), p.getGroupName())).toList();
    }

    @Transactional(readOnly = true)
    public List<RoleDto> roles() {
        return roleRepository.rolesPersonnel().stream().map(this::dto).toList();
    }

    public RoleDto creerRole(RoleRequest r) {
        String code = r.code() == null || r.code().isBlank()
                ? Slugs.unique(r.name(), c -> roleRepository.existsByCode(c.toUpperCase().replace('-', '_'))).toUpperCase().replace('-', '_')
                : r.code().strip();
        if (roleRepository.existsByCode(code)) {
            throw new ConflictException("ROLE_EXISTANT", "Un rôle porte déjà ce code.");
        }
        Role role = new Role();
        role.setCode(code);
        role.setStaff(true);
        role.setSystemRole(false);
        remplir(role, r);
        roleRepository.save(role);
        permissionService.invalider();
        audit.journaliser("ROLE_CREE", "role", role.getId(), role.getName() + " : " + String.join(", ", r.permissions()));
        return dto(role);
    }

    public RoleDto modifierRole(Long id, RoleRequest r) {
        Role role = roleRepository.findById(id).filter(Role::isStaff).orElseThrow(() -> new NotFoundException("Rôle introuvable."));
        if (Permissions.ROLE_SUPER_ADMIN.equals(role.getCode())) {
            throw new BusinessException("ROLE_PROTEGE", "Le rôle Super administrateur dispose toujours de tous les droits.");
        }
        remplir(role, r);
        roleRepository.flush();
        ApresCommit.executer(permissionService::invalider);
        permissionService.invalider();
        audit.journaliser("ROLE_MODIFIE", "role", id, role.getName() + " : " + String.join(", ", r.permissions()));
        return dto(role);
    }

    public void supprimerRole(Long id) {
        Role role = roleRepository.findById(id).filter(Role::isStaff).orElseThrow(() -> new NotFoundException("Rôle introuvable."));
        if (role.isSystemRole()) {
            throw new BusinessException("ROLE_PROTEGE", "Les rôles fournis par l'application ne peuvent pas être supprimés.");
        }
        long n = userRepository.countByRoleId(id);
        if (n > 0) {
            throw new BusinessException("ROLE_UTILISE", n + " compte(s) ont ce rôle : attribuez-leur un autre rôle d'abord.");
        }
        roleRepository.delete(role);
        ApresCommit.executer(permissionService::invalider);
        audit.journaliser("ROLE_SUPPRIME", "role", id, role.getName());
    }

    private void remplir(Role role, RoleRequest r) {
        if (!role.isSystemRole()) {
            role.setName(Textes.nettoyer(r.name()));
        }
        role.setDescription(Textes.nettoyer(r.description()));
        Set<String> codes = new HashSet<>(r.permissions());
        List<Permission> perms = permissionRepository.findByCodeIn(codes);
        if (perms.size() != codes.size()) {
            throw new BusinessException("PERMISSION_INCONNUE", "Une des permissions demandées n'existe pas.");
        }
        role.getPermissions().clear();
        role.getPermissions().addAll(perms);
    }

    private RoleDto dto(Role r) {
        return new RoleDto(r.getId(), r.getCode(), r.getName(), r.getDescription(), r.isSystemRole(),
                r.getPermissions().stream().map(Permission::getCode).sorted().toList(), userRepository.countByRoleId(r.getId()));
    }
}
