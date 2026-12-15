package com.nuali.service;

import com.nuali.dto.AdminDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.entity.*;
import com.nuali.enums.StockMovementType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.*;
import com.nuali.security.CurrentUser;
import com.nuali.util.MediaUrls;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Stock par variante. Toute variation passe par {@link #mouvement} : verrou de la ligne d'inventaire,
 * contrôle (jamais de quantité négative), mise à jour et écriture de l'historique.
 */
@Service
@RequiredArgsConstructor
public class StockService {
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository movementRepository;
    private final UserRepository userRepository;
    private final AuditService audit;

    /**
     * Applique une variation de stock sous verrou. Pour ADJUSTMENT, {@code valeur} est la nouvelle quantité ;
     * sinon c'est la quantité entrée (IN, RETURN) ou sortie (OUT, SALE).
     */
    @Transactional
    public StockMovement mouvement(Long variantId, StockMovementType type, int valeur, String raison, Order commande) {
        Inventory inv = inventoryRepository.verrouiller(variantId)
                .orElseThrow(() -> new NotFoundException("Variante introuvable."));
        return appliquer(inv, type, valeur, raison, commande);
    }

    /** Variation sur une ligne d'inventaire déjà verrouillée par l'appelant. */
    @Transactional
    public StockMovement appliquer(Inventory inv, StockMovementType type, int valeur, String raison, Order commande) {
        int avant = inv.getQuantity();
        int apres = switch (type) {
            case IN, RETURN -> avant + valeur;
            case OUT, SALE -> avant - valeur;
            case ADJUSTMENT -> valeur;
        };
        if (apres < 0) {
            throw new BusinessException("STOCK_NEGATIF", "Stock insuffisant : " + avant + " unité(s) disponible(s) pour "
                    + inv.getVariant().getProduct().getName() + " (" + inv.getVariant().getName() + ").");
        }
        if (type != StockMovementType.ADJUSTMENT && valeur <= 0) {
            throw new BusinessException("QUANTITE_INVALIDE", "La quantité doit être supérieure à zéro.");
        }
        inv.setQuantity(apres);
        StockMovement m = new StockMovement();
        m.setVariant(inv.getVariant());
        m.setType(type);
        m.setQuantity(apres - avant);
        m.setQuantityBefore(avant);
        m.setQuantityAfter(apres);
        m.setReason(raison);
        m.setOrder(commande);
        CurrentUser.optional().filter(p -> p.staff()).ifPresent(p -> m.setUser(userRepository.getReferenceById(p.id())));
        return movementRepository.save(m);
    }

    // ------------------------------------------------------------------ Administration

    @Transactional
    public MovementDto mouvementManuel(StockMovementRequest r) {
        if (r.type() == StockMovementType.SALE || r.type() == StockMovementType.RETURN) {
            throw new BusinessException("TYPE_INVALIDE", "Les ventes et retours sont enregistrés automatiquement par les commandes.");
        }
        StockMovement m = mouvement(r.variantId(), r.type(), r.quantity(), r.reason() == null ? null : r.reason().strip(), null);
        audit.journaliser("STOCK_" + r.type(), "variant", r.variantId(),
                m.getVariant().getSku() + " : " + m.getQuantityBefore() + " → " + m.getQuantityAfter()
                        + (r.reason() == null || r.reason().isBlank() ? "" : " (" + r.reason().strip() + ")"));
        return dto(m);
    }

    @Transactional(readOnly = true)
    public PageResponse<StockRow> etat(String q, String etat, int page, int size) {
        String motif = q == null || q.isBlank() ? null : "%" + q.strip().toLowerCase() + "%";
        String filtre = etat == null ? "ALL" : switch (etat) {
            case "LOW", "OUT" -> etat;
            default -> "ALL";
        };
        return PageResponse.of(inventoryRepository.chercher(motif, filtre, !"ALL".equals(filtre),
                        PageRequest.of(page, size, Sort.by("quantity").ascending().and(Sort.by("id")))),
                i -> {
                    ProductVariant v = i.getVariant();
                    Product p = v.getProduct();
                    return new StockRow(v.getId(), p.getId(), p.getName(), p.getReference(), v.getName(), v.getSku(),
                            MediaUrls.url(MediaUrls.PRODUITS, v.imageAffichee()), i.getQuantity(), p.getLowStockThreshold(),
                            statut(i.getQuantity(), p.getLowStockThreshold()), p.isActive() && v.isActive());
                });
    }

    @Transactional(readOnly = true)
    public PageResponse<MovementDto> historique(Long variantId, StockMovementType type, String q, int page, int size) {
        String motif = q == null || q.isBlank() ? null : "%" + q.strip().toLowerCase() + "%";
        return PageResponse.of(movementRepository.chercher(variantId, type, motif,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"))), StockService::dto);
    }

    @Transactional(readOnly = true)
    public StockSummary resume() {
        return new StockSummary(inventoryRepository.compterRuptures(), inventoryRepository.compterStocksFaibles());
    }

    public static String statut(int quantite, int seuil) {
        return quantite == 0 ? "OUT" : quantite <= seuil ? "LOW" : "OK";
    }

    static MovementDto dto(StockMovement m) {
        ProductVariant v = m.getVariant();
        return new MovementDto(m.getId(), m.getCreatedAt(), m.getType(), m.getQuantity(), m.getQuantityBefore(),
                m.getQuantityAfter(), m.getReason(), v.getProduct().getId(), v.getProduct().getName(), v.getName(), v.getSku(),
                m.getUser() == null ? null : m.getUser().fullName(),
                m.getOrder() == null ? null : m.getOrder().getId(), m.getOrder() == null ? null : m.getOrder().getOrderNumber());
    }
}
