package com.nuali.repository;

import com.nuali.entity.Banner;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BannerRepository extends JpaRepository<Banner, Long> {
    List<Banner> findByActiveTrueOrderByPositionAscIdAsc();

    List<Banner> findAllByOrderByPositionAscIdAsc();
}
