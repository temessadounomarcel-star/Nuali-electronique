package com.nuali.repository;

import com.nuali.entity.StockMovement;
import com.nuali.enums.StockMovementType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    @Query(value = """
            select m from StockMovement m join fetch m.variant v join fetch v.product p left join fetch m.user left join fetch m.order
            where (:variantId is null or v.id = :variantId) and (:type is null or m.type = :type)
            and (:q is null or lower(p.name) like :q or lower(v.sku) like :q)""",
            countQuery = """
            select count(m) from StockMovement m join m.variant v join v.product p
            where (:variantId is null or v.id = :variantId) and (:type is null or m.type = :type)
            and (:q is null or lower(p.name) like :q or lower(v.sku) like :q)""")
    Page<StockMovement> chercher(@Param("variantId") Long variantId, @Param("type") StockMovementType type,
                                 @Param("q") String q, Pageable pageable);
}
