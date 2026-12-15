package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.BrandAdmin;
import com.nuali.dto.AdminDtos.BrandRequest;
import com.nuali.entity.Brand;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.BrandRepository;
import com.nuali.repository.ProductRepository;
import com.nuali.util.MediaUrls;
import com.nuali.util.Slugs;
import com.nuali.util.Textes;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class BrandAdminService {
    private final BrandRepository repository;
    private final ProductRepository productRepository;
    private final FileStorageService fichiers;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<BrandAdmin> liste() {
        Map<Long, Long> compte = new HashMap<>();
        productRepository.compterParMarque().forEach(r -> compte.put((Long) r[0], (Long) r[1]));
        return repository.findAllByOrderByNameAsc().stream().map(b -> dto(b, compte.getOrDefault(b.getId(), 0L))).toList();
    }

    public BrandAdmin creer(BrandRequest r, MultipartFile logo) {
        if (repository.existsByNameIgnoreCase(r.name().strip())) {
            throw new ConflictException("MARQUE_EXISTANTE", "Cette marque existe déjà.");
        }
        Brand b = new Brand();
        b.setSlug(Slugs.unique(r.name(), repository::existsBySlug));
        remplir(b, r);
        if (logo != null && !logo.isEmpty()) {
            b.setLogo(fichiers.enregistrerImage(logo, MediaUrls.MARQUES));
        }
        repository.save(b);
        audit.journaliser("MARQUE_CREEE", "brand", b.getId(), b.getName());
        evictor.catalogue();
        return dto(b, 0);
    }

    public BrandAdmin modifier(Long id, BrandRequest r, MultipartFile logo) {
        Brand b = trouver(id);
        repository.findByNameIgnoreCase(r.name().strip()).filter(x -> !x.getId().equals(id)).ifPresent(x -> {
            throw new ConflictException("MARQUE_EXISTANTE", "Une autre marque porte déjà ce nom.");
        });
        remplir(b, r);
        if ((logo != null && !logo.isEmpty()) || r.removeLogo()) {
            String ancien = b.getLogo();
            b.setLogo(logo != null && !logo.isEmpty() ? fichiers.enregistrerImage(logo, MediaUrls.MARQUES) : null);
            fichiers.supprimer(MediaUrls.MARQUES, ancien);
        }
        audit.journaliser("MARQUE_MODIFIEE", "brand", b.getId(), b.getName());
        evictor.catalogue();
        return dto(b, productRepository.countByBrandId(id));
    }

    public void supprimer(Long id) {
        Brand b = trouver(id);
        long n = productRepository.countByBrandId(id);
        if (n > 0) {
            throw new BusinessException("MARQUE_UTILISEE", n + " produit(s) sont associés à cette marque : désactivez-la plutôt.");
        }
        repository.delete(b);
        fichiers.supprimer(MediaUrls.MARQUES, b.getLogo());
        audit.journaliser("MARQUE_SUPPRIMEE", "brand", id, b.getName());
        evictor.catalogue();
    }

    private void remplir(Brand b, BrandRequest r) {
        b.setName(Textes.nettoyer(r.name()));
        b.setDescription(Textes.multiligne(r.description()));
        b.setWebsite(Textes.nettoyer(r.website()));
        b.setFeatured(r.featured());
        b.setActive(r.active());
    }

    private Brand trouver(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Marque introuvable."));
    }

    static BrandAdmin dto(Brand b, long n) {
        return new BrandAdmin(b.getId(), b.getName(), b.getSlug(), b.getDescription(), MediaUrls.url(MediaUrls.MARQUES, b.getLogo()),
                b.getWebsite(), b.isFeatured(), b.isActive(), n);
    }
}
