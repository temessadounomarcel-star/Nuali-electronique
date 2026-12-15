package com.nuali.repository;

import com.nuali.entity.Permission;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PermissionRepository extends JpaRepository<Permission, Long> {
    List<Permission> findByCodeIn(Collection<String> codes);

    List<Permission> findAllByOrderByGroupNameAscIdAsc();
}
