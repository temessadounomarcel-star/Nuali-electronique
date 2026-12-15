package com.nuali.repository;

import com.nuali.entity.Inventory;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    /** Verrou exclusif (SELECT … FOR UPDATE) : deux commandes ne peuvent pas vendre la même unité. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select i from Inventory i join fetch i.variant v join fetch v.product p
            where v.id = :variantId""")
    Optional<Inventory> verrouiller(@Param("variantId") Long variantId);

    /** État des stocks : ALL, LOW (≤ seuil, > 0) ou OUT (0). */
    @Query(value = """
            select i from Inventory i join fetch i.variant v join fetch v.product p
            where (:q is null or lower(p.name) like :q or lower(v.sku) like :q or lower(p.reference) like :q)
            and (:etat = 'ALL'
                 or (:etat = 'OUT' and i.quantity = 0)
                 or (:etat = 'LOW' and i.quantity > 0 and i.quantity <= p.lowStockThreshold))
            and (:actifs = false or (p.active = true and v.active = true))""",
            countQuery = """
            select count(i) from Inventory i join i.variant v join v.product p
            where (:q is null or lower(p.name) like :q or lower(v.sku) like :q or lower(p.reference) like :q)
            and (:etat = 'ALL'
                 or (:etat = 'OUT' and i.quantity = 0)
                 or (:etat = 'LOW' and i.quantity > 0 and i.quantity <= p.lowStockThreshold))
            and (:actifs = false or (p.active = true and v.active = true))""")
    Page<Inventory> chercher(@Param("q") String q, @Param("etat") String etat, @Param("actifs") boolean actifs, Pageable pageable);

    @Query("""
            select count(i) from Inventory i join i.variant v join v.product p
            where p.active = true and v.active = true and i.quantity = 0""")
    long compterRuptures();

    @Query("""
            select count(i) from Inventory i join i.variant v join v.product p
            where p.active = true and v.active = true and i.quantity > 0 and i.quantity <= p.lowStockThreshold""")
    long compterStocksFaibles();
}
