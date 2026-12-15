package com.nuali.repository;

import com.nuali.entity.Order;
import com.nuali.enums.OrderStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByTrackingCode(String trackingCode);

    Optional<Order> findByIdAndUserId(Long id, Long userId);

    boolean existsByOrderNumber(String orderNumber);

    boolean existsByTrackingCode(String trackingCode);

    Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    @Query(value = """
            select o from Order o left join fetch o.payment
            where (:status is null or o.status = :status)
            and (:q is null or lower(o.orderNumber) like :q or lower(o.email) like :q or o.phone like :q
                 or lower(concat(o.firstName, ' ', o.lastName)) like :q)
            and (:from is null or o.createdAt >= :from) and (:to is null or o.createdAt < :to)""",
            countQuery = """
            select count(o) from Order o
            where (:status is null or o.status = :status)
            and (:q is null or lower(o.orderNumber) like :q or lower(o.email) like :q or o.phone like :q
                 or lower(concat(o.firstName, ' ', o.lastName)) like :q)
            and (:from is null or o.createdAt >= :from) and (:to is null or o.createdAt < :to)""")
    Page<Order> chercher(@Param("status") OrderStatus status, @Param("q") String q,
                         @Param("from") Instant from, @Param("to") Instant to, Pageable pageable);

    /** Utilisations d'un code promo par un client (compte ou e-mail), commandes annulées exclues. */
    @Query("""
            select count(o) from Order o where o.coupon.id = :couponId and o.status <> com.nuali.enums.OrderStatus.CANCELLED
            and ((:userId is not null and o.user.id = :userId) or lower(o.email) = lower(:email))""")
    long utilisationsCoupon(@Param("couponId") Long couponId, @Param("userId") Long userId, @Param("email") String email);

    long countByStatus(OrderStatus status);

    long countByUserId(Long userId);

    @Query("select coalesce(sum(o.total), 0) from Order o where o.user.id = :userId and o.status <> com.nuali.enums.OrderStatus.CANCELLED")
    java.math.BigDecimal totalDepense(@Param("userId") Long userId);

    @Query("select o.status, count(o) from Order o group by o.status")
    List<Object[]> compterParStatut();

    @Query("""
            select coalesce(sum(o.total), 0) from Order o
            where o.status <> com.nuali.enums.OrderStatus.CANCELLED and o.createdAt >= :from""")
    java.math.BigDecimal chiffreAffairesDepuis(@Param("from") Instant from);

    @Query("select coalesce(sum(o.total), 0) from Order o where o.status = com.nuali.enums.OrderStatus.DELIVERED")
    java.math.BigDecimal chiffreAffairesEncaisse();

    @Query("select count(o) from Order o where o.status <> com.nuali.enums.OrderStatus.CANCELLED and o.createdAt >= :from")
    long commandesDepuis(@Param("from") Instant from);

    /** Commandes non annulées depuis une date : [date de création, total]. */
    @Query("""
            select o.createdAt, o.total from Order o
            where o.status <> com.nuali.enums.OrderStatus.CANCELLED and o.createdAt >= :from""")
    List<Object[]> ventesDepuis(@Param("from") Instant from);

    @Query("select o from Order o left join fetch o.payment order by o.createdAt desc")
    List<Order> recentes(Pageable pageable);
}
