package com.nuali.repository;

import com.nuali.entity.Role;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByCode(String code);

    boolean existsByCode(String code);

    @Query("select distinct r from Role r left join fetch r.permissions where r.staff = true order by r.id")
    List<Role> rolesPersonnel();

    @Query("select distinct r from Role r left join fetch r.permissions")
    List<Role> tousAvecPermissions();
}
