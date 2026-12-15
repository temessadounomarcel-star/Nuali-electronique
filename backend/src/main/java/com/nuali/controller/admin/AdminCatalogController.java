package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.service.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Catégories, caractéristiques, marques et bannières (permission CATALOG_MANAGE ; lecture aussi pour PRODUCT_MANAGE). */
@Tag(name = "Administration — catalogue")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminCatalogController {
    private static final String LECTURE = "hasAnyAuthority('CATALOG_MANAGE','PRODUCT_MANAGE','PROMOTION_MANAGE','STOCK_MANAGE')";
    private static final String ECRITURE = "hasAuthority('CATALOG_MANAGE')";

    private final CategoryAdminService categories;
    private final AttributeAdminService attributes;
    private final BrandAdminService brands;
    private final BannerAdminService banners;

    // Catégories
    @PreAuthorize(LECTURE)
    @GetMapping("/categories")
    public List<CategoryAdmin> categories() {
        return categories.arbre();
    }

    @PreAuthorize(ECRITURE)
    @PostMapping(value = "/categories", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryAdmin createCategory(@Valid @RequestPart("data") CategoryRequest r,
                                        @RequestPart(value = "image", required = false) MultipartFile image) {
        return categories.creer(r, image);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping(value = "/categories/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CategoryAdmin updateCategory(@PathVariable Long id, @Valid @RequestPart("data") CategoryRequest r,
                                        @RequestPart(value = "image", required = false) MultipartFile image) {
        return categories.modifier(id, r, image);
    }

    @PreAuthorize(ECRITURE)
    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        categories.supprimer(id);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping("/categories/order")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest r) {
        categories.reordonner(r);
    }

    @PreAuthorize(LECTURE)
    @GetMapping("/categories/{id}/attributes")
    public List<CategoryAttributeDto> categoryAttributes(@PathVariable Long id) {
        return categories.modele(id);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping("/categories/{id}/attributes")
    public List<CategoryAttributeDto> setCategoryAttributes(@PathVariable Long id, @Valid @RequestBody CategoryAttributesRequest r) {
        return categories.definirModele(id, r);
    }

    // Caractéristiques
    @PreAuthorize(LECTURE)
    @GetMapping("/attributes")
    public List<AttributeDto> attributes() {
        return attributes.liste();
    }

    @PreAuthorize(ECRITURE)
    @PostMapping("/attributes")
    @ResponseStatus(HttpStatus.CREATED)
    public AttributeDto createAttribute(@Valid @RequestBody AttributeRequest r) {
        return attributes.creer(r);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping("/attributes/{id}")
    public AttributeDto updateAttribute(@PathVariable Long id, @Valid @RequestBody AttributeRequest r) {
        return attributes.modifier(id, r);
    }

    @PreAuthorize(ECRITURE)
    @DeleteMapping("/attributes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAttribute(@PathVariable Long id) {
        attributes.supprimer(id);
    }

    // Marques
    @PreAuthorize(LECTURE)
    @GetMapping("/brands")
    public List<BrandAdmin> brands() {
        return brands.liste();
    }

    @PreAuthorize(ECRITURE)
    @PostMapping(value = "/brands", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public BrandAdmin createBrand(@Valid @RequestPart("data") BrandRequest r,
                                  @RequestPart(value = "logo", required = false) MultipartFile logo) {
        return brands.creer(r, logo);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping(value = "/brands/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public BrandAdmin updateBrand(@PathVariable Long id, @Valid @RequestPart("data") BrandRequest r,
                                  @RequestPart(value = "logo", required = false) MultipartFile logo) {
        return brands.modifier(id, r, logo);
    }

    @PreAuthorize(ECRITURE)
    @DeleteMapping("/brands/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBrand(@PathVariable Long id) {
        brands.supprimer(id);
    }

    // Bannières
    @PreAuthorize(ECRITURE)
    @GetMapping("/banners")
    public List<BannerAdmin> banners() {
        return banners.liste();
    }

    @PreAuthorize(ECRITURE)
    @PostMapping(value = "/banners", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public BannerAdmin createBanner(@Valid @RequestPart("data") BannerRequest r,
                                    @RequestPart(value = "image", required = false) MultipartFile image) {
        return banners.creer(r, image);
    }

    @PreAuthorize(ECRITURE)
    @PutMapping(value = "/banners/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public BannerAdmin updateBanner(@PathVariable Long id, @Valid @RequestPart("data") BannerRequest r,
                                    @RequestPart(value = "image", required = false) MultipartFile image) {
        return banners.modifier(id, r, image);
    }

    @PreAuthorize(ECRITURE)
    @DeleteMapping("/banners/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBanner(@PathVariable Long id) {
        banners.supprimer(id);
    }
}
