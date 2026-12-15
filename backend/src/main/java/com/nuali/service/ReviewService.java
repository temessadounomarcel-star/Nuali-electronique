package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AccountDtos.MyReview;
import com.nuali.dto.AccountDtos.ReviewRequest;
import com.nuali.dto.AdminDtos.ReviewAdmin;
import com.nuali.dto.CatalogDtos.ReviewDto;
import com.nuali.dto.CatalogDtos.ReviewSummary;
import com.nuali.dto.PageResponse;
import com.nuali.entity.Product;
import com.nuali.entity.Review;
import com.nuali.enums.ReviewStatus;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.*;
import com.nuali.util.Textes;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Avis clients : un avis par client et par produit (modifiable), publié immédiatement, masquable par la modération.
 * La note moyenne du produit est recalculée à chaque changement.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;
    private final AuditService audit;
    private final CatalogCacheEvictor evictor;

    @Transactional(readOnly = true)
    public PageResponse<ReviewDto> avisProduit(String slug, int page, int size) {
        Product p = productRepository.findBySlug(slug).orElseThrow(() -> new NotFoundException("Produit introuvable."));
        return PageResponse.of(reviewRepository.parProduit(p.getId(), ReviewStatus.PUBLISHED,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"))), ReviewService::dto);
    }

    @Transactional(readOnly = true)
    public ReviewSummary resume(String slug) {
        Product p = productRepository.findBySlug(slug).orElseThrow(() -> new NotFoundException("Produit introuvable."));
        Long[] repartition = new Long[5];
        Arrays.fill(repartition, 0L);
        reviewRepository.repartition(p.getId()).forEach(r -> repartition[((Number) r[0]).intValue() - 1] = (Long) r[1]);
        return new ReviewSummary(p.getRatingAvg(), p.getRatingCount(), new ArrayList<>(Arrays.asList(repartition)));
    }

    @Transactional(readOnly = true)
    public Optional<MyReview> monAvis(Long userId, Long productId) {
        return reviewRepository.findByProductIdAndUserId(productId, userId).map(ReviewService::mien);
    }

    public MyReview publier(Long userId, ReviewRequest r) {
        Product p = productRepository.findById(r.productId()).filter(Product::isActive)
                .orElseThrow(() -> new NotFoundException("Produit introuvable."));
        Review avis = reviewRepository.findByProductIdAndUserId(p.getId(), userId).orElseGet(() -> {
            Review n = new Review();
            n.setProduct(p);
            n.setUser(userRepository.getReferenceById(userId));
            return n;
        });
        avis.setRating(r.rating());
        avis.setTitle(Textes.nettoyer(r.title()));
        avis.setComment(Textes.multiligne(r.comment()));
        avis.setVerifiedPurchase(orderItemRepository.achatLivre(userId, p.getId()));
        reviewRepository.saveAndFlush(avis);
        recalculer(p);
        return mien(avis);
    }

    public void supprimerMonAvis(Long userId, Long productId) {
        reviewRepository.findByProductIdAndUserId(productId, userId).ifPresent(a -> {
            Product p = a.getProduct();
            reviewRepository.delete(a);
            reviewRepository.flush();
            recalculer(p);
        });
    }

    // ------------------------------------------------------------------ Modération

    @Transactional(readOnly = true)
    public PageResponse<ReviewAdmin> chercher(ReviewStatus statut, int page, int size) {
        return PageResponse.of(reviewRepository.chercher(statut, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"))),
                a -> new ReviewAdmin(a.getId(), a.getProduct().getId(), a.getProduct().getName(), a.getProduct().getSlug(),
                        a.getUser().fullName(), a.getUser().getEmail(), a.getRating(), a.getTitle(), a.getComment(),
                        a.isVerifiedPurchase(), a.getStatus(), a.getCreatedAt()));
    }

    public void changerStatut(Long id, ReviewStatus statut) {
        Review a = reviewRepository.findById(id).orElseThrow(() -> new NotFoundException("Avis introuvable."));
        a.setStatus(statut);
        reviewRepository.flush();
        recalculer(a.getProduct());
        audit.journaliser("AVIS_" + statut, "review", id, a.getProduct().getName());
    }

    public void supprimer(Long id) {
        Review a = reviewRepository.findById(id).orElseThrow(() -> new NotFoundException("Avis introuvable."));
        Product p = a.getProduct();
        reviewRepository.delete(a);
        reviewRepository.flush();
        recalculer(p);
        audit.journaliser("AVIS_SUPPRIME", "review", id, p.getName());
    }

    private void recalculer(Product p) {
        long n = 0;
        long somme = 0;
        for (Object[] r : reviewRepository.repartition(p.getId())) {
            long c = (Long) r[1];
            n += c;
            somme += c * ((Number) r[0]).intValue();
        }
        p.setRatingCount((int) n);
        p.setRatingAvg(n == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(somme).divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP));
        evictor.catalogue();
    }

    static ReviewDto dto(Review a) {
        String nom = a.getUser().getLastName();
        String auteur = a.getUser().getFirstName() + (nom == null || nom.isBlank() ? "" : " " + nom.charAt(0) + ".");
        return new ReviewDto(a.getId(), a.getRating(), a.getTitle(), a.getComment(), auteur, a.isVerifiedPurchase(), a.getCreatedAt());
    }

    static MyReview mien(Review a) {
        return new MyReview(a.getId(), a.getProduct().getId(), a.getRating(), a.getTitle(), a.getComment(), a.getStatus().name(),
                a.getCreatedAt());
    }
}
