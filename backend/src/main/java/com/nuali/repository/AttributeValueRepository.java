package com.nuali.repository;

import com.nuali.entity.AttributeValue;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttributeValueRepository extends JpaRepository<AttributeValue, Long> {

    /** Valeurs des caractéristiques filtrables pour un ensemble de produits : [code, nom, unité, valeur, nombre, type]. */
    @Query("""
            select a.code, a.name, a.unit, v.value, count(v), a.type from AttributeValue v join v.attribute a
            where a.filterable = true and v.product.id in :ids
            group by a.code, a.name, a.unit, v.value, a.type order by a.name, v.value""")
    List<Object[]> facettes(@Param("ids") Collection<Long> ids);
}
