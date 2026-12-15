package com.nuali.repository;

import com.nuali.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByRoleStaffTrue();

    long countByRoleCode(String code);

    long countByRoleId(Long roleId);

    long countByRoleCodeAndActiveTrue(String code);

    @Query("""
            select u from User u where u.role.staff = false
            and (:q is null or lower(u.email) like :q or lower(concat(u.firstName, ' ', u.lastName)) like :q or u.phone like :q)""")
    Page<User> chercherClients(@Param("q") String q, Pageable pageable);

    @Query("select u from User u where u.role.staff = true order by u.lastName, u.firstName")
    List<User> personnel();
}
