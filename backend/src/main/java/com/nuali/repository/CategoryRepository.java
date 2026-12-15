package com.nuali.repository;

import com.nuali.entity.Category;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findAllByOrderByPositionAscNameAsc();

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);

    long countByParentId(Long parentId);

    List<Category> findByParentIdOrderByPositionAscNameAsc(Long parentId);

    List<Category> findByParentIsNullOrderByPositionAscNameAsc();
}
