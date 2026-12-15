package com.nuali.repository;

import com.nuali.entity.Review;
import com.nuali.enums.ReviewStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    @Query(value = "select r from Review r join fetch r.user where r.product.id = :productId and r.status = :status",
            countQuery = "select count(r) from Review r where r.product.id = :productId and r.status = :status")
    Page<Review> parProduit(@Param("productId") Long productId, @Param("status") ReviewStatus status, Pageable pageable);

    Optional<Review> findByProductIdAndUserId(Long productId, Long userId);

    @Query("select r.rating, count(r) from Review r where r.product.id = :productId and r.status = com.nuali.enums.ReviewStatus.PUBLISHED group by r.rating")
    List<Object[]> repartition(@Param("productId") Long productId);

    @Query(value = """
            select r from Review r join fetch r.user join fetch r.product
            where (:status is null or r.status = :status)""",
            countQuery = "select count(r) from Review r where (:status is null or r.status = :status)")
    Page<Review> chercher(@Param("status") ReviewStatus status, Pageable pageable);
}
