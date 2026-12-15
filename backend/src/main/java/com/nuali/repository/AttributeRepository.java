package com.nuali.repository;

import com.nuali.entity.Attribute;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttributeRepository extends JpaRepository<Attribute, Long> {
    List<Attribute> findAllByOrderByNameAsc();

    boolean existsByCode(String code);

    Optional<Attribute> findByCode(String code);
}
