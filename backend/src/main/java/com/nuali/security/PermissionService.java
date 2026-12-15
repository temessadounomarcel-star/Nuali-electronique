package com.nuali.security;

import com.nuali.entity.Permission;
import com.nuali.entity.Role;
import com.nuali.repository.RoleRepository;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Permissions de chaque rôle, lues en base et gardées en mémoire. Elles sont relues dès qu'un rôle est modifié :
 * un changement de permissions s'applique immédiatement, sans attendre l'expiration des jetons.
 */
@Service
@RequiredArgsConstructor
public class PermissionService {
    private final RoleRepository roleRepository;
    private volatile Map<String, Set<String>> parRole;

    @Transactional(readOnly = true)
    public Set<String> permissions(String roleCode) {
        Map<String, Set<String>> m = parRole;
        if (m == null) {
            m = charger();
        }
        return m.getOrDefault(roleCode, Set.of());
    }

    public void invalider() {
        parRole = null;
    }

    private synchronized Map<String, Set<String>> charger() {
        if (parRole == null) {
            Map<String, Set<String>> m = new ConcurrentHashMap<>();
            for (Role r : roleRepository.tousAvecPermissions()) {
                m.put(r.getCode(), r.getPermissions().stream().map(Permission::getCode).collect(Collectors.toUnmodifiableSet()));
            }
            parRole = m;
        }
        return parRole;
    }
}
