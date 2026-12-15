package com.nuali.repository;

import com.nuali.entity.DeliveryZone;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryZoneRepository extends JpaRepository<DeliveryZone, Long> {
    List<DeliveryZone> findByActiveTrueOrderByPositionAscNameAsc();

    List<DeliveryZone> findAllByOrderByPositionAscNameAsc();

    boolean existsByNameIgnoreCase(String name);
}
