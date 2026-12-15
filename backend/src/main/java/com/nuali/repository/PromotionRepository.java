package com.nuali.repository;

import com.nuali.entity.Promotion;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PromotionRepository extends JpaRepository<Promotion, Long> {

    /**
     * Couples [id produit, prix produit, promotion] en cours. La collection pr.products n'est volontairement
     * pas chargée (join fetch filtré) : dans une même transaction, une promotion déjà gérée garderait une
     * collection partielle et des produits perdraient leur remise.
     */
    @Query("""
            select p.id, p.price, pr from Promotion pr join pr.products p
            where pr.active = true and pr.startsAt <= :now and pr.endsAt > :now and p.id in :ids""")
    List<Object[]> enCoursPour(@Param("ids") Collection<Long> productIds, @Param("now") Instant now);

    @Query("""
            select distinct p.id from Promotion pr join pr.products p
            where pr.active = true and pr.startsAt <= :now and pr.endsAt > :now and p.active = true""")
    List<Long> produitsEnPromotion(@Param("now") Instant now);

    @Query("select distinct pr from Promotion pr left join fetch pr.products order by pr.startsAt desc")
    List<Promotion> toutesAvecProduits();
}
