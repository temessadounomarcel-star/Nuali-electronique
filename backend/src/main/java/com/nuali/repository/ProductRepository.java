package com.nuali.repository;

import com.nuali.entity.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    Optional<Product> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsByReference(String reference);

    boolean existsByReferenceAndIdNot(String reference, Long id);

    long countByCategoryId(Long categoryId);

    long countByBrandId(Long brandId);

    long countByActiveTrue();

    @Query("select count(p) from Product p join p.extraCategories c where c.id = :categoryId")
    long countParCategorieSecondaire(@Param("categoryId") Long categoryId);

    @Query("select p.category.id, count(p) from Product p where p.active = true group by p.category.id")
    List<Object[]> compterParCategorie();

    @Query("select p.brand.id, count(p) from Product p where p.active = true and p.brand is not null group by p.brand.id")
    List<Object[]> compterParMarque();

    @Query("select p from Product p where p.active = true and p.featured = true order by p.updatedAt desc")
    List<Product> vedettes(Pageable pageable);

    @Query("select p from Product p where p.active = true order by p.createdAt desc, p.id desc")
    List<Product> nouveautes(Pageable pageable);

    @Query("select p from Product p where p.active = true and p.soldCount > 0 order by p.soldCount desc, p.id desc")
    List<Product> meilleuresVentes(Pageable pageable);

    @Query("""
            select p from Product p where p.active = true and p.id <> :id
            and (p.category.id = :categoryId or (:brandId is not null and p.brand.id = :brandId))
            order by case when p.category.id = :categoryId then 0 else 1 end, p.soldCount desc, p.id desc""")
    List<Product> similaires(@Param("id") Long id, @Param("categoryId") Long categoryId,
                             @Param("brandId") Long brandId, Pageable pageable);

    @Modifying
    @Query("update Product p set p.soldCount = p.soldCount + :delta where p.id = :id")
    void ajusterVentes(@Param("id") Long id, @Param("delta") int delta);
}
