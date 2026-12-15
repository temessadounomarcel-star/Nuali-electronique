package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.AttributeDto;
import com.nuali.dto.AdminDtos.AttributeRequest;
import com.nuali.entity.Attribute;
import com.nuali.enums.AttributeType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.AttributeRepository;
import com.nuali.util.Slugs;
import com.nuali.util.Textes;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Bibliothèque des caractéristiques techniques (RAM, autonomie, Bluetooth…). */
@Service
@RequiredArgsConstructor
@Transactional
public class AttributeAdminService {
    private final AttributeRepository repository;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<AttributeDto> liste() {
        return repository.findAllByOrderByNameAsc().stream().map(AttributeAdminService::dto).toList();
    }

    public AttributeDto creer(AttributeRequest r) {
        String code = r.code() == null || r.code().isBlank()
                ? Slugs.unique(r.name(), c -> repository.existsByCode(c.replace('-', '_'))).replace('-', '_')
                : r.code().strip();
        if (repository.existsByCode(code)) {
            throw new ConflictException("CODE_UTILISE", "Ce code de caractéristique existe déjà.");
        }
        Attribute a = new Attribute();
        a.setCode(code);
        remplir(a, r);
        repository.save(a);
        audit.journaliser("CARACTERISTIQUE_CREEE", "attribute", a.getId(), a.getName());
        return dto(a);
    }

    public AttributeDto modifier(Long id, AttributeRequest r) {
        Attribute a = repository.findById(id).orElseThrow(() -> new NotFoundException("Caractéristique introuvable."));
        remplir(a, r);
        audit.journaliser("CARACTERISTIQUE_MODIFIEE", "attribute", a.getId(), a.getName());
        evictor.catalogue();
        return dto(a);
    }

    public void supprimer(Long id) {
        Attribute a = repository.findById(id).orElseThrow(() -> new NotFoundException("Caractéristique introuvable."));
        repository.delete(a);
        audit.journaliser("CARACTERISTIQUE_SUPPRIMEE", "attribute", id, a.getName());
        evictor.catalogue();
    }

    private void remplir(Attribute a, AttributeRequest r) {
        a.setName(Textes.nettoyer(r.name()));
        a.setType(r.type());
        a.setUnit(Textes.nettoyer(r.unit()));
        List<String> options = r.options() == null ? List.of()
                : r.options().stream().map(Textes::nettoyer).filter(Objects::nonNull).map(o -> o.replace("|", "/")).distinct().toList();
        if (r.type() == AttributeType.SELECT && options.isEmpty()) {
            throw new BusinessException("OPTIONS_REQUISES", "Une liste de choix doit comporter au moins une option.");
        }
        a.setOptions(r.type() == AttributeType.SELECT ? String.join("|", options) : null);
        a.setFilterable(r.filterable());
    }

    static AttributeDto dto(Attribute a) {
        return new AttributeDto(a.getId(), a.getCode(), a.getName(), a.getType(), a.getUnit(), a.optionsListe(), a.isFilterable());
    }
}
