package com.nuali.controller;

import com.nuali.dto.PageDtos.SitePageDto;
import com.nuali.dto.PageDtos.SitePageRequest;
import com.nuali.service.SitePageService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Pages du site")
@RestController
@RequiredArgsConstructor
public class SitePageController {
    private final SitePageService pages;

    /** Lecture publique (sous /api/catalog, ouvert sans connexion). */
    @GetMapping("/api/catalog/pages/{slug}")
    public SitePageDto page(@PathVariable String slug) {
        return pages.page(slug);
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @GetMapping("/api/admin/pages")
    public List<SitePageDto> list() {
        return pages.toutes();
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PutMapping("/api/admin/pages/{slug}")
    public SitePageDto update(@PathVariable String slug, @Valid @RequestBody SitePageRequest r) {
        return pages.modifier(slug, r);
    }
}
