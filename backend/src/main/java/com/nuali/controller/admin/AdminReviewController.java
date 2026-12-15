package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.ReviewAdmin;
import com.nuali.dto.AdminDtos.ReviewStatusRequest;
import com.nuali.dto.PageResponse;
import com.nuali.enums.ReviewStatus;
import com.nuali.service.ReviewService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — avis clients")
@RestController
@RequestMapping("/api/admin/reviews")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('REVIEW_MANAGE')")
public class AdminReviewController {
    private final ReviewService reviews;

    @GetMapping
    public PageResponse<ReviewAdmin> list(@RequestParam(required = false) ReviewStatus status, @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return reviews.chercher(status, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    @PatchMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void status(@PathVariable Long id, @Valid @RequestBody ReviewStatusRequest r) {
        reviews.changerStatut(id, r.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        reviews.supprimer(id);
    }
}
