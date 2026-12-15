package com.nuali.repository;

import com.nuali.entity.ProductVariant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Long id);

    @Query("""
            select v from ProductVariant v join fetch v.product p left join fetch p.brand left join fetch v.inventory
            where v.id in :ids""")
    List<ProductVariant> avecProduit(@Param("ids") Collection<Long> ids);
}
