package com.nuali.service;

import com.nuali.config.AppProperties;
import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.OrderDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.entity.*;
import com.nuali.enums.OrderStatus;
import com.nuali.enums.PaymentStatus;
import com.nuali.enums.StockMovementType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.NotFoundException;
import com.nuali.mapper.OrderMapper;
import com.nuali.repository.*;
import com.nuali.security.CurrentUser;
import com.nuali.util.ApresCommit;
import com.nuali.util.Textes;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

/** Consultation et cycle de vie des commandes (client, suivi invité, administration). */
@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StockService stockService;
    private final MailService mailService;
    private final AuditService audit;
    private final CatalogCacheEvictor evictor;
    private final AppProperties props;

    // ------------------------------------------------------------------ Client et suivi

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> mesCommandes(Long userId, int page, int size) {
        return PageResponse.of(orderRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size)), OrderMapper::resume);
    }

    @Transactional(readOnly = true)
    public OrderDetail maCommande(Long userId, Long id) {
        return OrderMapper.detail(orderRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new NotFoundException("Commande introuvable.")), false);
    }

    @Transactional(readOnly = true)
    public OrderDetail suivre(String code) {
        return OrderMapper.detail(orderRepository.findByTrackingCode(code.strip().toUpperCase())
                .orElseThrow(() -> new NotFoundException("Aucune commande ne correspond à ce code de suivi.")), false);
    }

    /** Un client peut annuler sa commande tant qu'elle n'a pas été confirmée. */
    @Transactional
    public OrderDetail annulerParClient(Long userId, Long id, String raison) {
        Order o = orderRepository.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Commande introuvable."));
        if (o.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("ANNULATION_IMPOSSIBLE",
                    "Cette commande est déjà " + o.getStatus().libelle().toLowerCase() + " : contactez-nous pour l'annuler.");
        }
        String note = raison == null || raison.isBlank() ? "Annulée par le client" : "Annulée par le client : " + Textes.nettoyer(raison);
        appliquerStatut(o, OrderStatus.CANCELLED, note, null);
        audit.journaliser("COMMANDE_ANNULEE_CLIENT", "order", o.getId(), o.getOrderNumber());
        return OrderMapper.detail(o, false);
    }

    // ------------------------------------------------------------------ Administration

    @Transactional(readOnly = true)
    public PageResponse<OrderSummary> chercher(OrderStatus statut, String q, LocalDate du, LocalDate au, int page, int size) {
        String motif = q == null || q.isBlank() ? null : "%" + q.strip().toLowerCase() + "%";
        Instant debut = du == null ? null : du.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant fin = au == null ? null : au.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        return PageResponse.of(orderRepository.chercher(statut, motif, debut, fin,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"))), OrderMapper::resume);
    }

    @Transactional(readOnly = true)
    public OrderDetail detail(Long id) {
        return OrderMapper.detail(trouver(id), true);
    }

    @Transactional
    public OrderDetail changerStatut(Long id, StatusRequest r) {
        Order o = trouver(id);
        if (!o.getStatus().peutPasserA(r.status())) {
            throw new BusinessException("TRANSITION_INTERDITE", "Impossible de passer de « " + o.getStatus().libelle()
                    + " » à « " + r.status().libelle() + " ».");
        }
        String avant = o.getStatus().libelle();
        User auteur = CurrentUser.optional().map(p -> userRepository.getReferenceById(p.id())).orElse(null);
        appliquerStatut(o, r.status(), Textes.nettoyer(r.note()), auteur);
        audit.journaliser("COMMANDE_STATUT", "order", o.getId(), o.getOrderNumber() + " : " + avant + " → " + r.status().libelle());
        return OrderMapper.detail(o, true);
    }

    @Transactional
    public OrderDetail majPaiement(Long id, PaymentUpdateRequest r) {
        Order o = trouver(id);
        Payment p = o.getPayment();
        if (p == null) {
            throw new BusinessException("PAIEMENT_ABSENT", "Aucun paiement associé à cette commande.");
        }
        if (r.status() == PaymentStatus.PAID && o.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("PAIEMENT_IMPOSSIBLE", "Une commande annulée ne peut pas être encaissée.");
        }
        if (r.status() == PaymentStatus.REFUNDED && p.getStatus() != PaymentStatus.PAID) {
            throw new BusinessException("REMBOURSEMENT_IMPOSSIBLE", "Seul un paiement encaissé peut être remboursé.");
        }
        p.setStatus(r.status());
        p.setPaidAt(r.status() == PaymentStatus.PAID ? Instant.now() : p.getPaidAt());
        if (r.transactionRef() != null && !r.transactionRef().isBlank()) {
            p.setTransactionRef(r.transactionRef().strip());
        }
        audit.journaliser("PAIEMENT_" + r.status(), "order", o.getId(), o.getOrderNumber() + " : " + p.getAmount());
        return OrderMapper.detail(o, true);
    }

    private Order trouver(Long id) {
        return orderRepository.findById(id).orElseThrow(() -> new NotFoundException("Commande introuvable."));
    }

    /**
     * Applique un changement de statut et ses conséquences : annulation → stock restitué (mouvements RETURN),
     * ventes et utilisation du code promo décomptées, paiement annulé ; livraison → paiement encaissé.
     */
    void appliquerStatut(Order o, OrderStatus statut, String note, User auteur) {
        if (statut == OrderStatus.CANCELLED) {
            o.getItems().stream().filter(i -> i.getVariant() != null)
                    .sorted(Comparator.comparing(i -> i.getVariant().getId()))
                    .forEach(i -> {
                        inventoryRepository.verrouiller(i.getVariant().getId()).ifPresent(inv ->
                                stockService.appliquer(inv, StockMovementType.RETURN, i.getQuantity(), "Annulation " + o.getOrderNumber(), o));
                        if (i.getProduct() != null) {
                            productRepository.ajusterVentes(i.getProduct().getId(), -i.getQuantity());
                        }
                    });
            if (o.getCoupon() != null) {
                o.getCoupon().setUsedCount(Math.max(0, o.getCoupon().getUsedCount() - 1));
            }
            if (o.getPayment() != null && o.getPayment().getStatus() == PaymentStatus.PENDING) {
                o.getPayment().setStatus(PaymentStatus.CANCELLED);
            }
            o.setCancelReason(note);
            evictor.catalogue();
        }
        if (statut == OrderStatus.DELIVERED && o.getPayment() != null && o.getPayment().getStatus() == PaymentStatus.PENDING) {
            o.getPayment().setStatus(PaymentStatus.PAID);
            o.getPayment().setPaidAt(Instant.now());
        }
        o.setStatus(statut);
        o.ajouterHistorique(statut, note, auteur);
        notifierClient(o);
    }

    private void notifierClient(Order o) {
        String message = switch (o.getStatus()) {
            case CONFIRMED -> "Bonne nouvelle : votre commande est confirmée. Nous la préparons.";
            case SHIPPED -> "Votre commande est en route. Préparez le montant à régler au livreur.";
            case DELIVERED -> "Votre commande a été livrée. Merci de votre confiance !";
            case CANCELLED -> "Votre commande a été annulée." + (o.getCancelReason() == null ? "" : " (" + o.getCancelReason() + ")");
            default -> null;
        };
        if (message == null) {
            return;
        }
        String html = """
                <p>Bonjour %s,</p><p>%s</p>
                <p>Commande <strong>%s</strong> — statut : <strong>%s</strong>.</p>
                <p><a href="%s/suivi/%s" style="color:#2563eb">Voir le suivi de ma commande</a></p>""".formatted(
                HtmlUtils.htmlEscape(o.getFirstName()), HtmlUtils.htmlEscape(message), o.getOrderNumber(),
                o.getStatus().libelle(), props.frontendUrl(), o.getTrackingCode());
        String email = o.getEmail();
        String sujet = "Commande " + o.getOrderNumber() + " : " + o.getStatus().libelle().toLowerCase();
        ApresCommit.executer(() -> mailService.envoyer(email, sujet, html));
    }

    @Transactional(readOnly = true)
    public List<OrderSummary> recentes(int n) {
        return orderRepository.recentes(PageRequest.of(0, n)).stream().map(OrderMapper::resume).toList();
    }
}
