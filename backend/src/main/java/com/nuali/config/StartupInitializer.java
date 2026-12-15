package com.nuali.config;

import com.nuali.entity.User;
import com.nuali.repository.RoleRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.Permissions;
import com.nuali.util.MediaUrls;
import com.nuali.util.Textes;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Au démarrage : crée les dossiers d'upload, puis un premier super administrateur si aucun compte du personnel
 * n'existe et que ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD sont définis.
 */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class StartupInitializer implements ApplicationRunner {
    private final AppProperties props;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        Path racine = Path.of(props.uploads().dir()).toAbsolutePath().normalize();
        for (String dossier : new String[] {MediaUrls.PRODUITS, MediaUrls.CATEGORIES, MediaUrls.MARQUES, MediaUrls.BANNIERES}) {
            Files.createDirectories(racine.resolve(dossier));
        }
        creerSuperAdmin();
    }

    private void creerSuperAdmin() {
        var cfg = props.bootstrapAdmin();
        if (cfg == null || cfg.email() == null || cfg.email().isBlank() || cfg.password() == null || cfg.password().isBlank()) {
            if (userRepository.countByRoleStaffTrue() == 0) {
                log.warn("Aucun compte du personnel : définissez ADMIN_BOOTSTRAP_EMAIL et ADMIN_BOOTSTRAP_PASSWORD puis redémarrez.");
            }
            return;
        }
        if (userRepository.countByRoleStaffTrue() > 0) {
            return;
        }
        if (cfg.password().length() < 8) {
            log.warn("ADMIN_BOOTSTRAP_PASSWORD trop court (8 caractères minimum) : super administrateur non créé.");
            return;
        }
        String email = Textes.email(cfg.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            log.warn("ADMIN_BOOTSTRAP_EMAIL correspond déjà à un compte client : super administrateur non créé.");
            return;
        }
        User u = new User();
        u.setEmail(email);
        u.setFirstName("Super");
        u.setLastName("Administrateur");
        u.setPasswordHash(passwordEncoder.encode(cfg.password()));
        u.setRole(roleRepository.findByCode(Permissions.ROLE_SUPER_ADMIN).orElseThrow());
        u.setEmailVerified(true);
        userRepository.save(u);
        log.info("Super administrateur initial créé : {}", Textes.masquer(email));
    }
}
