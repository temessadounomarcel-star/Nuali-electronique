package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.service.PromotionAdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — promotions et codes promo")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('PROMOTION_MANAGE')")
public class AdminPromotionController {
    private final PromotionAdminService service;

    @GetMapping("/promotions")
    public List<PromotionDto> promotions() {
        return service.promotions();
    }

    @PostMapping("/promotions")
    @ResponseStatus(HttpStatus.CREATED)
    public PromotionDto create(@Valid @RequestBody PromotionRequest r) {
        return service.creerPromotion(r);
    }

    @PutMapping("/promotions/{id}")
    public PromotionDto update(@PathVariable Long id, @Valid @RequestBody PromotionRequest r) {
        return service.modifierPromotion(id, r);
    }

    @DeleteMapping("/promotions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.supprimerPromotion(id);
    }

    @GetMapping("/coupons")
    public List<CouponDto> coupons() {
        return service.coupons();
    }

    @PostMapping("/coupons")
    @ResponseStatus(HttpStatus.CREATED)
    public CouponDto createCoupon(@Valid @RequestBody CouponRequest r) {
        return service.creerCoupon(r);
    }

    @PutMapping("/coupons/{id}")
    public CouponDto updateCoupon(@PathVariable Long id, @Valid @RequestBody CouponRequest r) {
        return service.modifierCoupon(id, r);
    }

    @DeleteMapping("/coupons/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCoupon(@PathVariable Long id) {
        service.supprimerCoupon(id);
    }
}
