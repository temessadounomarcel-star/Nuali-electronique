package com.nuali.service;

import com.nuali.dto.PageDtos.SitePageDto;
import com.nuali.dto.PageDtos.SitePageRequest;
import com.nuali.entity.SitePage;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.SitePageRepository;
import com.nuali.util.Textes;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Pages de contenu du site : lecture publique, modification réservée au super administrateur. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SitePageService {
    private final SitePageRepository repository;
    private final AuditService audit;

    public List<SitePageDto> toutes() {
        return repository.findAllByOrderByPositionAscIdAsc().stream().map(SitePageService::dto).toList();
    }

    public SitePageDto page(String slug) {
        return dto(trouver(slug));
    }

    @Transactional
    public SitePageDto modifier(String slug, SitePageRequest r) {
        SitePage p = trouver(slug);
        p.setTitle(Textes.nettoyer(r.title()));
        String contenu = Textes.multiligne(r.content());
        p.setContent(contenu == null ? "" : contenu);
        repository.saveAndFlush(p);
        audit.journaliser("PAGE_MODIFIEE", "site_page", p.getId(), p.getTitle());
        return dto(p);
    }

    private SitePage trouver(String slug) {
        return repository.findBySlug(slug).orElseThrow(() -> new NotFoundException("Page introuvable."));
    }

    private static SitePageDto dto(SitePage p) {
        return new SitePageDto(p.getSlug(), p.getTitle(), p.getContent(), p.getUpdatedAt());
    }
}
