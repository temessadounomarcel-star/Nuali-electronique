package com.nuali.repository;

import com.nuali.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    @Query("""
            select a from AuditLog a where (:q is null or lower(a.action) like :q or lower(a.userEmail) like :q
            or lower(a.details) like :q or lower(a.entityType) like :q)""")
    Page<AuditLog> chercher(@Param("q") String q, Pageable pageable);
}
