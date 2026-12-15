package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.BannerAdmin;
import com.nuali.dto.AdminDtos.BannerRequest;
import com.nuali.entity.Banner;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.BannerRepository;
import com.nuali.util.MediaUrls;
import com.nuali.util.Textes;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class BannerAdminService {
    private final BannerRepository repository;
    private final FileStorageService fichiers;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<BannerAdmin> liste() {
        return repository.findAllByOrderByPositionAscIdAsc().stream().map(BannerAdminService::dto).toList();
    }

    public BannerAdmin creer(BannerRequest r, MultipartFile image) {
        Banner b = new Banner();
        remplir(b, r, image);
        repository.save(b);
        audit.journaliser("BANNIERE_CREEE", "banner", b.getId(), b.getTitle());
        evictor.catalogue();
        return dto(b);
    }

    public BannerAdmin modifier(Long id, BannerRequest r, MultipartFile image) {
        Banner b = repository.findById(id).orElseThrow(() -> new NotFoundException("Bannière introuvable."));
        remplir(b, r, image);
        audit.journaliser("BANNIERE_MODIFIEE", "banner", id, b.getTitle());
        evictor.catalogue();
        return dto(b);
    }

    public void supprimer(Long id) {
        Banner b = repository.findById(id).orElseThrow(() -> new NotFoundException("Bannière introuvable."));
        repository.delete(b);
        fichiers.supprimer(MediaUrls.BANNIERES, b.getImage());
        audit.journaliser("BANNIERE_SUPPRIMEE", "banner", id, b.getTitle());
        evictor.catalogue();
    }

    private void remplir(Banner b, BannerRequest r, MultipartFile image) {
        b.setTitle(Textes.nettoyer(r.title()));
        b.setSubtitle(Textes.nettoyer(r.subtitle()));
        b.setLinkUrl(Textes.nettoyer(r.linkUrl()));
        b.setLinkLabel(Textes.nettoyer(r.linkLabel()));
        b.setPosition(r.position());
        b.setActive(r.active());
        if ((image != null && !image.isEmpty()) || r.removeImage()) {
            String ancienne = b.getImage();
            b.setImage(image != null && !image.isEmpty() ? fichiers.enregistrerImage(image, MediaUrls.BANNIERES) : null);
            fichiers.supprimer(MediaUrls.BANNIERES, ancienne);
        }
    }

    static BannerAdmin dto(Banner b) {
        return new BannerAdmin(b.getId(), b.getTitle(), b.getSubtitle(), MediaUrls.url(MediaUrls.BANNIERES, b.getImage()),
                b.getLinkUrl(), b.getLinkLabel(), b.getPosition(), b.isActive());
    }
}
