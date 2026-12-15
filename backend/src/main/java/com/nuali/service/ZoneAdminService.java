package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.ZoneAdmin;
import com.nuali.dto.AdminDtos.ZoneRequest;
import com.nuali.entity.DeliveryZone;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.DeliveryZoneRepository;
import com.nuali.util.Montants;
import com.nuali.util.Textes;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Modes et zones de livraison avec leurs frais. */
@Service
@RequiredArgsConstructor
@Transactional
public class ZoneAdminService {
    private final DeliveryZoneRepository repository;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<ZoneAdmin> liste() {
        return repository.findAllByOrderByPositionAscNameAsc().stream().map(ZoneAdminService::dto).toList();
    }

    public ZoneAdmin creer(ZoneRequest r) {
        if (repository.existsByNameIgnoreCase(r.name().strip())) {
            throw new ConflictException("ZONE_EXISTANTE", "Cette zone de livraison existe déjà.");
        }
        DeliveryZone z = new DeliveryZone();
        remplir(z, r);
        repository.save(z);
        audit.journaliser("LIVRAISON_CREEE", "zone", z.getId(), z.getName() + " : " + z.getFee());
        evictor.catalogue();
        return dto(z);
    }

    public ZoneAdmin modifier(Long id, ZoneRequest r) {
        DeliveryZone z = repository.findById(id).orElseThrow(() -> new NotFoundException("Zone introuvable."));
        repository.findAll().stream().filter(x -> !x.getId().equals(id) && x.getName().equalsIgnoreCase(r.name().strip()))
                .findAny().ifPresent(x -> {
                    throw new ConflictException("ZONE_EXISTANTE", "Une autre zone porte déjà ce nom.");
                });
        remplir(z, r);
        audit.journaliser("LIVRAISON_MODIFIEE", "zone", id, z.getName() + " : " + z.getFee());
        evictor.catalogue();
        return dto(z);
    }

    /** Les commandes gardent le nom de la zone : la suppression ne touche pas l'historique. */
    public void supprimer(Long id) {
        DeliveryZone z = repository.findById(id).orElseThrow(() -> new NotFoundException("Zone introuvable."));
        repository.delete(z);
        audit.journaliser("LIVRAISON_SUPPRIMEE", "zone", id, z.getName());
        evictor.catalogue();
    }

    private void remplir(DeliveryZone z, ZoneRequest r) {
        z.setName(Textes.nettoyer(r.name()));
        z.setFee(Montants.arrondir(r.fee()));
        z.setDelayLabel(Textes.nettoyer(r.delayLabel()));
        z.setPosition(r.position());
        z.setActive(r.active());
    }

    static ZoneAdmin dto(DeliveryZone z) {
        return new ZoneAdmin(z.getId(), z.getName(), z.getFee(), z.getDelayLabel(), z.getPosition(), z.isActive());
    }
}
