package com.nuali.repository;

import com.nuali.entity.SitePage;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SitePageRepository extends JpaRepository<SitePage, Long> {
    Optional<SitePage> findBySlug(String slug);

    List<SitePage> findAllByOrderByPositionAscIdAsc();
}
