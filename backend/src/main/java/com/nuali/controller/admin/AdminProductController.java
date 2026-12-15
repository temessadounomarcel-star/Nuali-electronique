package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.dto.CatalogDtos.ImageDto;
import com.nuali.dto.PageResponse;
import com.nuali.service.ProductAdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@Tag(name = "Administration — produits")
@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
public class AdminProductController {
    private final ProductAdminService products;

    @PreAuthorize("hasAnyAuthority('PRODUCT_MANAGE','PROMOTION_MANAGE')")
    @GetMapping
    public PageResponse<ProductAdminRow> list(@RequestParam(required = false) String q, @RequestParam(required = false) Long categoryId,
                                              @RequestParam(required = false) Long brandId, @RequestParam(required = false) Boolean active,
                                              @RequestParam(required = false) String sort,
                                              @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return products.liste(q, categoryId, brandId, active, sort, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @GetMapping("/{id}")
    public ProductAdminDetail detail(@PathVariable Long id) {
        return products.detail(id);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductAdminDetail create(@Valid @RequestBody ProductRequest r) {
        return products.creer(r);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PutMapping("/{id}")
    public ProductAdminDetail update(@PathVariable Long id, @Valid @RequestBody ProductRequest r) {
        return products.modifier(id, r);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PatchMapping("/{id}/active")
    public ProductAdminDetail active(@PathVariable Long id, @RequestBody ActiveRequest r) {
        return products.activer(id, r.active());
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @DeleteMapping("/{id}")
    public Map<String, Boolean> delete(@PathVariable Long id) {
        return Map.of("deleted", products.supprimer(id));
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ImageDto> addImages(@PathVariable Long id, @RequestPart("files") List<MultipartFile> files) {
        return products.ajouterImages(id, files);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @DeleteMapping("/{id}/images/{imageId}")
    public List<ImageDto> deleteImage(@PathVariable Long id, @PathVariable Long imageId) {
        return products.supprimerImage(id, imageId);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PutMapping("/{id}/images/order")
    public List<ImageDto> orderImages(@PathVariable Long id, @Valid @RequestBody ImageOrderRequest r) {
        return products.ordonnerImages(id, r.ids());
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PostMapping(value = "/{id}/variants/{variantId}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VariantAdmin variantImage(@PathVariable Long id, @PathVariable Long variantId, @RequestPart("file") MultipartFile file) {
        return products.imageVariante(id, variantId, file);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @DeleteMapping("/{id}/variants/{variantId}/image")
    public VariantAdmin deleteVariantImage(@PathVariable Long id, @PathVariable Long variantId) {
        return products.supprimerImageVariante(id, variantId);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PostMapping(value = "/{id}/description-images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ImageDto> addDescriptionImages(@PathVariable Long id, @RequestPart("files") List<MultipartFile> files) {
        return products.ajouterImagesDescription(id, files);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @DeleteMapping("/{id}/description-images/{imageId}")
    public List<ImageDto> deleteDescriptionImage(@PathVariable Long id, @PathVariable Long imageId) {
        return products.supprimerImageDescription(id, imageId);
    }

    @PreAuthorize("hasAuthority('PRODUCT_MANAGE')")
    @PutMapping("/{id}/description-images/order")
    public List<ImageDto> orderDescriptionImages(@PathVariable Long id, @Valid @RequestBody ImageOrderRequest r) {
        return products.ordonnerImagesDescription(id, r.ids());
    }
}
