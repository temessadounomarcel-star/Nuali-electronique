package com.nuali.repository;

import com.nuali.entity.Favorite;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FavoriteRepository extends JpaRepository<Favorite, Favorite.Id> {
    @Query("select f from Favorite f join fetch f.product p where f.id.userId = :userId and p.active = true order by f.createdAt desc")
    List<Favorite> parClient(@Param("userId") Long userId);

    @Query("select f.id.productId from Favorite f where f.id.userId = :userId")
    List<Long> idsProduits(@Param("userId") Long userId);
}
