package com.nuali.repository;

import com.nuali.entity.OrderItem;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    boolean existsByProductId(Long productId);

    boolean existsByVariantId(Long variantId);

    @Query("""
            select count(i) > 0 from OrderItem i where i.product.id = :productId and i.order.user.id = :userId
            and i.order.status = com.nuali.enums.OrderStatus.DELIVERED""")
    boolean achatLivre(@Param("userId") Long userId, @Param("productId") Long productId);

    /** Produits les plus vendus (commandes non annulées) : [productId, nom, quantité, montant]. */
    @Query("""
            select i.product.id, i.productName, sum(i.quantity), sum(i.lineTotal) from OrderItem i
            where i.order.status <> com.nuali.enums.OrderStatus.CANCELLED and i.product is not null
            group by i.product.id, i.productName order by sum(i.quantity) desc""")
    List<Object[]> plusVendus(Pageable pageable);
}
