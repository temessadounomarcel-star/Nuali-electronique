package com.nuali.service;

import com.nuali.config.AppProperties;
import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.CartDtos.StockProblem;
import com.nuali.dto.OrderDtos.CheckoutRequest;
import com.nuali.dto.OrderDtos.OrderDetail;
import com.nuali.entity.*;
import com.nuali.enums.OrderStatus;
import com.nuali.enums.StockMovementType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.StockInsuffisantException;
import com.nuali.mapper.OrderMapper;
import com.nuali.repository.*;
import com.nuali.security.AuthPrincipal;
import com.nuali.util.ApresCommit;
import com.nuali.util.Jetons;
import com.nuali.util.Montants;
import com.nuali.util.Textes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

/**
 * Validation d'une commande en une seule transaction : verrouillage des lignes de stock (ordre croissant des
 * variantes, pour éviter les interblocages), contrôle, décrément avec historique, prix et promotions relus en base,
 * code promo verrouillé, commande, paiement « à la livraison » et historique. Tout est annulé en cas d'erreur.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CheckoutService {
    private static final DateTimeFormatter JOUR = DateTimeFormatter.ofPattern("yyMMdd");

    private final InventoryRepository inventoryRepository;
    private final DeliveryZoneRepository zoneRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final AddressRepository addressRepository;
    private final StockService stockService;
    private final CouponService couponService;
    private final PricingService pricing;
    private final CartService cartService;
    private final SettingsService settings;
    private final MailService mailService;
    private final CatalogCacheEvictor evictor;
    private final AppProperties props;

    @Transactional
    public OrderDetail commander(CheckoutRequest r, AuthPrincipal principal) {
        User client = principal != null && !principal.staff() ? userRepository.findById(principal.id()).orElse(null) : null;
        DeliveryZone zone = zoneRepository.findById(r.zoneId()).filter(DeliveryZone::isActive)
                .orElseThrow(() -> new BusinessException("LIVRAISON_INVALIDE", "Choisissez un mode de livraison dans la liste."));

        // Ordre déterministe des verrous : deux commandes simultanées ne peuvent pas s'interbloquer.
        TreeMap<Long, Integer> demandes = new TreeMap<>(CartService.fusionner(r.items()));
        if (demandes.isEmpty()) {
            throw new BusinessException("PANIER_VIDE", "Votre panier est vide.");
        }
        int maxParArticle = settings.quantiteMaxParArticle();
        List<Inventory> stocks = new ArrayList<>();
        List<StockProblem> problemes = new ArrayList<>();
        for (var e : demandes.entrySet()) {
            Optional<Inventory> verrou = inventoryRepository.verrouiller(e.getKey());
            if (verrou.isEmpty() || !verrou.get().getVariant().isActive() || !verrou.get().getVariant().getProduct().isActive()) {
                problemes.add(new StockProblem(e.getKey(), verrou.map(i -> i.getVariant().getProduct().getName()).orElse("Article indisponible"),
                        verrou.map(i -> i.getVariant().getName()).orElse(""), e.getValue(), 0));
                continue;
            }
            Inventory inv = verrou.get();
            int disponible = Math.min(maxParArticle, inv.getQuantity());
            if (e.getValue() > disponible) {
                problemes.add(new StockProblem(e.getKey(), inv.getVariant().getProduct().getName(), inv.getVariant().getName(),
                        e.getValue(), disponible));
            }
            stocks.add(inv);
        }
        if (!problemes.isEmpty()) {
            throw new StockInsuffisantException(problemes);
        }

        Order o = new Order();
        o.setUser(client);
        o.setOrderNumber(nouveauNumero());
        o.setTrackingCode(nouveauCodeSuivi());
        o.setStatus(OrderStatus.PENDING);
        o.setFirstName(Textes.nettoyer(r.firstName()));
        o.setLastName(Textes.nettoyer(r.lastName()));
        o.setEmail(Textes.email(r.email()));
        o.setPhone(Textes.telephone(r.phone()));
        o.setAddressLine1(Textes.nettoyer(r.addressLine1()));
        o.setAddressLine2(Textes.nettoyer(r.addressLine2()));
        o.setCity(Textes.nettoyer(r.city()));
        o.setDeliveryZone(zone);
        o.setDeliveryZoneName(zone.getName());
        o.setNotes(Textes.multiligne(r.notes()));

        Map<Long, Promotion> promos = pricing.promotions(stocks.stream().map(i -> i.getVariant().getProduct().getId()).distinct().toList());
        BigDecimal sousTotal = BigDecimal.ZERO;
        for (Inventory inv : stocks) {
            ProductVariant v = inv.getVariant();
            Product p = v.getProduct();
            int quantite = demandes.get(v.getId());
            BigDecimal origine = Montants.arrondir(v.prixEffectif());
            BigDecimal unitaire = PricingService.prixFinal(origine, promos.get(p.getId()));
            OrderItem ligne = new OrderItem();
            ligne.setProduct(p);
            ligne.setVariant(v);
            ligne.setProductName(p.getName());
            ligne.setVariantName(v.getName());
            ligne.setSku(v.getSku());
            ligne.setImage(v.imageAffichee());
            ligne.setOriginalPrice(origine);
            ligne.setUnitPrice(unitaire);
            ligne.setQuantity(quantite);
            ligne.setLineTotal(Montants.arrondir(unitaire.multiply(BigDecimal.valueOf(quantite))));
            o.ajouterLigne(ligne);
            sousTotal = sousTotal.add(ligne.getLineTotal());
        }
        o.setSubtotal(Montants.arrondir(sousTotal));

        BigDecimal remise = BigDecimal.ZERO.setScale(2);
        if (r.couponCode() != null && !r.couponCode().isBlank()) {
            Coupon coupon = couponService.consommer(r.couponCode(), o.getSubtotal(), client == null ? null : client.getId(), o.getEmail());
            remise = coupon.remise(o.getSubtotal());
            o.setCoupon(coupon);
            o.setCouponCode(coupon.getCode());
        }
        o.setDiscountAmount(remise);
        BigDecimal seuil = settings.seuilLivraisonOfferte();
        boolean offerte = seuil.signum() > 0 && o.getSubtotal().subtract(remise).compareTo(seuil) >= 0;
        o.setShippingFee(offerte ? BigDecimal.ZERO.setScale(2) : Montants.arrondir(zone.getFee()));
        o.setTotal(Montants.arrondir(Montants.max0(o.getSubtotal().subtract(remise)).add(o.getShippingFee())));

        Payment paiement = new Payment();
        paiement.setOrder(o);
        paiement.setAmount(o.getTotal());
        o.setPayment(paiement);
        o.ajouterHistorique(OrderStatus.PENDING, client == null ? "Commande passée (invité)" : "Commande passée", null);
        orderRepository.saveAndFlush(o);

        // Décrément du stock (lignes déjà verrouillées) + historique, et compteur des ventes.
        for (Inventory inv : stocks) {
            int quantite = demandes.get(inv.getVariant().getId());
            stockService.appliquer(inv, StockMovementType.SALE, quantite, "Commande " + o.getOrderNumber(), o);
            productRepository.ajusterVentes(inv.getVariant().getProduct().getId(), quantite);
        }
        if (client != null) {
            cartService.retirer(client.getId(), demandes.keySet());
            if (r.saveAddress()) {
                enregistrerAdresse(client, o, zone);
            }
        }
        evictor.catalogue();
        log.info("Commande {} enregistrée ({} article(s), total {})", o.getOrderNumber(), o.nombreArticles(), o.getTotal());
        envoyerConfirmation(o);
        return OrderMapper.detail(o, false);
    }

    private void enregistrerAdresse(User client, Order o, DeliveryZone zone) {
        boolean premiere = addressRepository.countByUserId(client.getId()) == 0;
        boolean existe = addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(client.getId()).stream()
                .anyMatch(a -> a.getLine1().equalsIgnoreCase(o.getAddressLine1()) && a.getCity().equalsIgnoreCase(o.getCity()));
        if (existe) {
            return;
        }
        Address a = new Address();
        a.setUser(client);
        a.setLabel(premiere ? "Domicile" : "Adresse " + (addressRepository.countByUserId(client.getId()) + 1));
        a.setRecipientName(o.fullName());
        a.setPhone(o.getPhone());
        a.setLine1(o.getAddressLine1());
        a.setLine2(o.getAddressLine2());
        a.setCity(o.getCity());
        a.setZone(zone);
        a.setDefaultAddress(premiere);
        addressRepository.save(a);
    }

    private String nouveauNumero() {
        String jour = LocalDate.now(ZoneOffset.UTC).format(JOUR);
        for (int i = 0; i < 10; i++) {
            String n = "NE" + jour + "-" + Jetons.code(5);
            if (!orderRepository.existsByOrderNumber(n)) {
                return n;
            }
        }
        throw new IllegalStateException("Impossible de générer un numéro de commande unique");
    }

    private String nouveauCodeSuivi() {
        for (int i = 0; i < 10; i++) {
            String c = Jetons.codeSuivi();
            if (!orderRepository.existsByTrackingCode(c)) {
                return c;
            }
        }
        throw new IllegalStateException("Impossible de générer un code de suivi unique");
    }

    private void envoyerConfirmation(Order o) {
        String devise = settings.devise();
        String lien = props.frontendUrl() + "/suivi/" + o.getTrackingCode();
        StringBuilder lignes = new StringBuilder();
        o.getItems().forEach(l -> lignes.append("<li>").append(HtmlUtils.htmlEscape(l.getProductName()))
                .append(ProductVariant.STANDARD.equals(l.getVariantName()) ? "" : " — " + HtmlUtils.htmlEscape(l.getVariantName()))
                .append(" × ").append(l.getQuantity()).append(" : ").append(l.getLineTotal()).append(' ').append(devise).append("</li>"));
        String html = """
                <p>Bonjour %s,</p>
                <p>Merci pour votre commande <strong>%s</strong>. Elle est enregistrée et va être confirmée par notre équipe.</p>
                <ul>%s</ul>
                <p><strong>Total : %s %s</strong> (livraison : %s %s), payable à la livraison.</p>
                <p><a href="%s" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Suivre ma commande</a></p>
                <p style="color:#64748b;font-size:13px">Code de suivi : %s</p>""".formatted(
                HtmlUtils.htmlEscape(o.getFirstName()), o.getOrderNumber(), lignes, o.getTotal(), devise,
                o.getShippingFee(), devise, lien, o.getTrackingCode());
        String email = o.getEmail();
        String sujet = "Confirmation de votre commande " + o.getOrderNumber();
        ApresCommit.executer(() -> mailService.envoyer(email, sujet, html));
    }
}
