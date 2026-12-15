package com.nuali.config;

import com.nuali.entity.*;
import com.nuali.enums.DiscountType;
import com.nuali.enums.StockMovementType;
import com.nuali.repository.*;
import com.nuali.service.StockService;
import com.nuali.util.Slugs;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Catalogue de démonstration (DEMO_DATA=true) : marques, produits avec variantes, caractéristiques et stock,
 * une promotion et un code promo. Créé une seule fois, uniquement si la base ne contient aucun produit.
 * Les produits n'ont pas de photo : ajoutez-les depuis l'administration. À laisser désactivé en production.
 */
@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
public class DemoDataInitializer implements ApplicationRunner {
    private final AppProperties props;
    private final ProductRepository productRepository;
    private final BrandRepository brandRepository;
    private final CategoryRepository categoryRepository;
    private final AttributeRepository attributeRepository;
    private final PromotionRepository promotionRepository;
    private final CouponRepository couponRepository;
    private final StockService stockService;

    private record V(String nom, String prix, int stock) {}

    private record P(String nom, String categorie, String marque, String prix, int garantie, boolean vedette,
                     String resume, String description, List<V> variantes, Map<String, String> specs) {}

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!props.demoData() || productRepository.count() > 0) {
            return;
        }
        Map<String, Brand> marques = new HashMap<>();
        for (String nom : List.of("Apple", "Samsung", "Xiaomi", "Tecno", "Infinix", "HP", "Lenovo", "Asus", "Logitech",
                "JBL", "Sony", "Anker", "TP-Link", "SanDisk", "Kingston", "Huawei", "Oppo", "Epson")) {
            Brand b = brandRepository.findByNameIgnoreCase(nom).orElseGet(() -> {
                Brand n = new Brand();
                n.setName(nom);
                n.setSlug(Slugs.unique(nom, brandRepository::existsBySlug));
                n.setFeatured(true);
                return brandRepository.save(n);
            });
            marques.put(nom, b);
        }
        Map<String, Attribute> attributs = new HashMap<>();
        attributeRepository.findAll().forEach(a -> attributs.put(a.getCode(), a));

        List<Product> crees = new ArrayList<>();
        int i = 0;
        for (P d : produits()) {
            Product p = new Product();
            p.setReference(String.format("NE-DEMO%03d", ++i));
            p.setName(d.nom());
            p.setSlug(Slugs.unique(d.nom(), productRepository::existsBySlug));
            p.setShortDescription(d.resume());
            p.setDescription(d.description());
            p.setBrand(marques.get(d.marque()));
            p.setCategory(categoryRepository.findBySlug(d.categorie()).orElseThrow());
            p.setPrice(new BigDecimal(d.prix()));
            p.setWarrantyMonths(d.garantie());
            p.setFeatured(d.vedette());
            p.setLowStockThreshold(3);
            int pos = 0;
            for (V v : d.variantes()) {
                ProductVariant pv = new ProductVariant();
                pv.setProduct(p);
                pv.setName(v.nom());
                pv.setSku(p.getReference() + (d.variantes().size() == 1 ? "" : "-" + (pos + 1)));
                pv.setPrice(v.prix() == null ? null : new BigDecimal(v.prix()));
                pv.setPosition(pos++);
                pv.setInventory(new Inventory(pv, 0));
                p.getVariants().add(pv);
            }
            d.specs().forEach((code, valeur) -> {
                Attribute a = attributs.get(code);
                if (a != null) {
                    p.getAttributeValues().add(new AttributeValue(p, a, valeur));
                }
            });
            productRepository.saveAndFlush(p);
            for (int k = 0; k < d.variantes().size(); k++) {
                int q = d.variantes().get(k).stock();
                if (q > 0) {
                    stockService.mouvement(p.getVariants().get(k).getId(), StockMovementType.IN, q, "Stock initial (démonstration)", null);
                }
            }
            crees.add(p);
        }

        Promotion promo = new Promotion();
        promo.setName("Offre de lancement");
        promo.setDescription("Remise sur une sélection d'audio et d'accessoires.");
        promo.setType(DiscountType.PERCENT);
        promo.setValue(new BigDecimal("15"));
        promo.setStartsAt(Instant.now().minus(Duration.ofDays(1)));
        promo.setEndsAt(Instant.now().plus(Duration.ofDays(30)));
        crees.stream().filter(p -> Set.of("ecouteurs-bluetooth", "airpods-equivalents", "enceintes-bluetooth", "powerbanks", "chargeurs")
                .contains(p.getCategory().getSlug())).forEach(p -> promo.getProducts().add(p));
        promotionRepository.save(promo);

        if (!couponRepository.existsByCodeIgnoreCase("BIENVENUE10")) {
            Coupon c = new Coupon();
            c.setCode("BIENVENUE10");
            c.setDescription("10 % sur la première commande (démonstration)");
            c.setType(DiscountType.PERCENT);
            c.setValue(new BigDecimal("10"));
            c.setMinOrderAmount(new BigDecimal("500"));
            c.setMaxDiscount(new BigDecimal("1000"));
            c.setUsageLimitPerUser(1);
            couponRepository.save(c);
        }
        log.info("Catalogue de démonstration créé : {} produits, {} marques", crees.size(), marques.size());
    }

    private static List<P> produits() {
        return List.of(
                new P("iPhone 15", "smartphones-apple", "Apple", "9490", 12, true,
                        "Écran Super Retina XDR 6,1\", puce A16 Bionic, Dynamic Island et USB-C.",
                        "L'iPhone 15 associe un design en verre teinté dans la masse à un appareil photo principal de 48 Mpx.\n\nRecharge USB-C, Dynamic Island et autonomie pour toute la journée.",
                        List.of(new V("128 Go · Noir", null, 6), new V("256 Go · Bleu", "10990", 4)),
                        Map.of("modele", "iPhone 15", "ram", "6 Go", "stockage", "128 Go", "taille_ecran", "6.1",
                                "appareil_photo", "48 Mpx + 12 Mpx ultra grand-angle", "batterie", "3349", "connectivite", "5G",
                                "double_sim", "true", "systeme", "iOS")),
                new P("Samsung Galaxy S24", "smartphones-samsung", "Samsung", "8990", 24, true,
                        "Écran Dynamic AMOLED 2X 120 Hz, Galaxy AI et triple capteur photo.",
                        "Compact et puissant, le Galaxy S24 profite des fonctions Galaxy AI : traduction en direct, retouche photo intelligente et recherche par entourage.",
                        List.of(new V("8 Go / 256 Go · Onyx", null, 5), new V("8 Go / 512 Go · Violet", "10490", 2)),
                        Map.of("modele", "Galaxy S24", "ram", "8 Go", "stockage", "256 Go", "taille_ecran", "6.2",
                                "appareil_photo", "50 Mpx + 12 Mpx + 10 Mpx", "batterie", "4000", "connectivite", "5G",
                                "double_sim", "true", "systeme", "Android")),
                new P("Redmi Note 13 Pro", "smartphones-redmi", "Xiaomi", "3290", 12, false,
                        "Capteur 200 Mpx, écran AMOLED 120 Hz et charge rapide 67 W.",
                        "Le Redmi Note 13 Pro offre un rapport qualité-prix remarquable avec son capteur 200 Mpx stabilisé et sa charge turbo 67 W.",
                        List.of(new V("8 Go / 256 Go", null, 12)),
                        Map.of("modele", "Redmi Note 13 Pro", "ram", "8 Go", "stockage", "256 Go", "taille_ecran", "6.67",
                                "appareil_photo", "200 Mpx + 8 Mpx + 2 Mpx", "batterie", "5100", "connectivite", "4G",
                                "double_sim", "true", "systeme", "Android")),
                new P("Tecno Camon 30", "smartphones-tecno", "Tecno", "2490", 12, false,
                        "Écran AMOLED 6,78\", 50 Mpx avec stabilisation et batterie 5000 mAh.",
                        "Le Camon 30 mise sur la photo : capteur principal 50 Mpx stabilisé et selfie 50 Mpx avec mise au point automatique.",
                        List.of(new V("8 Go / 256 Go", null, 9)),
                        Map.of("modele", "Camon 30", "ram", "8 Go", "stockage", "256 Go", "taille_ecran", "6.78",
                                "appareil_photo", "50 Mpx + 2 Mpx", "batterie", "5000", "connectivite", "4G", "double_sim", "true",
                                "systeme", "Android")),
                new P("Infinix Note 40", "smartphones-infinix", "Infinix", "2190", 12, false,
                        "Charge filaire 45 W et sans fil 15 W, écran AMOLED 120 Hz.",
                        "Infinix Note 40 : grande batterie, charge rapide filaire et sans fil, et un écran AMOLED fluide pour les jeux et la vidéo.",
                        List.of(new V("8 Go / 256 Go", null, 0)),
                        Map.of("modele", "Note 40", "ram", "8 Go", "stockage", "256 Go", "taille_ecran", "6.78",
                                "batterie", "5000", "connectivite", "4G", "double_sim", "true", "systeme", "Android")),
                new P("HP Pavilion 15", "pc-portables", "HP", "7490", 12, true,
                        "Intel Core i5 13e génération, 16 Go de RAM, SSD 512 Go, écran Full HD 15,6\".",
                        "Un portable polyvalent pour le travail et les études : processeur Intel Core i5, 16 Go de mémoire et SSD rapide de 512 Go.",
                        List.of(new V("Standard", null, 7)),
                        Map.of("processeur", "Intel Core i5-1335U", "ram", "16 Go", "stockage", "512 Go", "type_stockage", "SSD",
                                "carte_graphique", "Intel Iris Xe", "taille_ecran", "15.6", "systeme", "Windows 11", "autonomie", "8")),
                new P("Lenovo IdeaPad Slim 3", "pc-portables", "Lenovo", "5290", 12, false,
                        "AMD Ryzen 5, 8 Go de RAM, SSD 512 Go, écran 15,6\" Full HD.",
                        "Fin et léger, l'IdeaPad Slim 3 accompagne vos journées avec son processeur Ryzen 5 économe et son clavier confortable.",
                        List.of(new V("Standard", null, 2)),
                        Map.of("processeur", "AMD Ryzen 5 7520U", "ram", "8 Go", "stockage", "512 Go", "type_stockage", "SSD",
                                "carte_graphique", "AMD Radeon 610M", "taille_ecran", "15.6", "systeme", "Windows 11")),
                new P("Asus TUF Gaming A15", "ordinateurs-gaming", "Asus", "11990", 24, true,
                        "Ryzen 7, GeForce RTX 4060 8 Go, écran 144 Hz, 16 Go de RAM.",
                        "Conçu pour durer et pour jouer : certification militaire, RTX 4060, écran 144 Hz et refroidissement renforcé.",
                        List.of(new V("16 Go / 512 Go", null, 3), new V("32 Go / 1 To", "13990", 1)),
                        Map.of("processeur", "AMD Ryzen 7 7735HS", "ram", "16 Go", "stockage", "512 Go",
                                "carte_graphique", "NVIDIA GeForce RTX 4060", "memoire_video", "8 Go", "taille_ecran", "15.6",
                                "frequence", "144", "systeme", "Windows 11")),
                new P("Écran Samsung 27\" Full HD 75 Hz", "ecrans", "Samsung", "1490", 24, false,
                        "Dalle IPS 27 pouces, bords fins et technologie anti-scintillement.",
                        "Idéal pour la bureautique et le multimédia, cet écran 27 pouces offre des couleurs fidèles et un confort visuel durable.",
                        List.of(new V("Standard", null, 8)),
                        Map.of("taille_ecran", "27", "resolution", "Full HD", "frequence", "75", "type_dalle", "IPS",
                                "connecteurs", "HDMI, VGA")),
                new P("Logitech MX Master 3S", "souris", "Logitech", "990", 12, false,
                        "Souris sans fil silencieuse, capteur 8000 DPI et défilement électromagnétique.",
                        "La référence des souris de productivité : clics silencieux, défilement ultra-rapide et connexion à trois appareils.",
                        List.of(new V("Graphite", null, 10), new V("Gris pâle", null, 4)),
                        Map.of("type_connexion", "Sans fil 2,4 GHz", "dpi", "8000", "autonomie", "70")),
                new P("Clavier mécanique Logitech G413", "claviers", "Logitech", "790", 12, false,
                        "Switchs mécaniques Romer-G, rétroéclairage et châssis en aluminium.",
                        "Un clavier gaming robuste avec repose-mains et port USB passthrough.",
                        List.of(new V("Standard", null, 5)),
                        Map.of("type_connexion", "Filaire", "switch_clavier", "Mécanique", "compatibilite", "Windows, macOS")),
                new P("Imprimante Epson EcoTank L3250", "imprimantes", "Epson", "1990", 24, false,
                        "Multifonction Wi-Fi à réservoirs : impression, copie et numérisation à très faible coût.",
                        "Avec ses réservoirs rechargeables, l'EcoTank L3250 imprime des milliers de pages sans cartouche.",
                        List.of(new V("Standard", null, 4)),
                        Map.of("type_impression", "Jet d'encre", "fonctions", "Impression, copie, numérisation", "connecteurs", "USB, Wi-Fi")),
                new P("SSD Kingston NV2 1 To", "disques-ssd", "Kingston", "690", 36, false,
                        "SSD NVMe PCIe 4.0 jusqu'à 3500 Mo/s en lecture.",
                        "Accélérez démarrage et chargements avec ce SSD M.2 NVMe compact et économe.",
                        List.of(new V("Standard", null, 15)),
                        Map.of("capacite", "1 To", "type_stockage", "SSD", "interface", "NVMe PCIe 4.0")),
                new P("Mémoire Kingston Fury Beast 16 Go DDR4", "ram", "Kingston", "490", 36, false,
                        "Barrette DDR4 3200 MHz pour PC de bureau.",
                        "Mémoire fiable et performante, compatible Intel XMP et AMD Ryzen.",
                        List.of(new V("Standard", null, 20)),
                        Map.of("capacite", "16 Go", "type_memoire", "DDR4", "frequence_memoire", "3200")),
                new P("Samsung Galaxy Buds FE", "ecouteurs-bluetooth", "Samsung", "990", 12, true,
                        "Réduction active du bruit, son puissant et autonomie de 21 h avec le boîtier.",
                        "Des écouteurs confortables avec réduction de bruit active et commandes tactiles.",
                        List.of(new V("Graphite", null, 10), new V("Blanc", null, 7)),
                        Map.of("type_connexion", "Bluetooth", "bluetooth", "5.2", "autonomie", "21", "reduction_bruit", "true",
                                "microphone", "true")),
                new P("Apple AirPods (3e génération)", "airpods-equivalents", "Apple", "2290", 12, true,
                        "Audio spatial personnalisé, égalisation adaptative et boîtier MagSafe.",
                        "Les AirPods de 3e génération offrent un son immersif et jusqu'à 30 heures d'écoute avec le boîtier.",
                        List.of(new V("Standard", null, 6)),
                        Map.of("type_connexion", "Bluetooth", "bluetooth", "5.0", "autonomie", "30", "reduction_bruit", "false",
                                "microphone", "true", "compatibilite", "iPhone, iPad, Mac, Android")),
                new P("Sony WH-1000XM5", "casques-audio", "Sony", "3990", 12, true,
                        "Casque à réduction de bruit de référence, 30 h d'autonomie.",
                        "Huit microphones et deux processeurs pour une réduction de bruit exceptionnelle et des appels d'une grande clarté.",
                        List.of(new V("Noir", null, 3), new V("Argent", null, 2)),
                        Map.of("type_connexion", "Filaire + Bluetooth", "bluetooth", "5.2", "autonomie", "30",
                                "reduction_bruit", "true", "microphone", "true")),
                new P("JBL Flip 6", "enceintes-bluetooth", "JBL", "1290", 12, false,
                        "Enceinte portable étanche IP67, son JBL Original Pro, 12 h d'autonomie.",
                        "Robuste et puissante, la Flip 6 vous suit partout : plage, piscine ou randonnée.",
                        List.of(new V("Noir", null, 8), new V("Bleu", null, 5), new V("Rouge", null, 0)),
                        Map.of("puissance", "30", "bluetooth", "5.1", "autonomie", "12", "etancheite", "IP67")),
                new P("Câble Anker USB-C vers Lightning 1,8 m", "lightning", "Anker", "190", 18, false,
                        "Certifié MFi, charge rapide jusqu'à 20 W, gaine tressée.",
                        "Un câble durable testé pour plus de 35 000 flexions, compatible charge rapide iPhone.",
                        List.of(new V("Standard", null, 40)),
                        Map.of("connecteurs", "USB-C vers Lightning", "longueur", "1.8", "puissance_charge", "20")),
                new P("Chargeur Anker Nano 30 W USB-C", "chargeurs", "Anker", "290", 18, false,
                        "Chargeur compact GaN 30 W pour smartphones, tablettes et petits portables.",
                        "Technologie GaN : 30 W dans un format ultra-compact.",
                        List.of(new V("Standard", null, 25)),
                        Map.of("puissance_charge", "30", "connecteurs", "USB-C", "compatibilite", "iPhone, Samsung, iPad, MacBook Air")),
                new P("Câble HDMI 2.1 8K 2 m", "hdmi", "Anker", "150", 12, false,
                        "HDMI 2.1 haut débit 48 Gbit/s : 8K à 60 Hz et 4K à 120 Hz.",
                        "Idéal pour consoles nouvelle génération, téléviseurs et écrans haute fréquence.",
                        List.of(new V("Standard", null, 30)),
                        Map.of("connecteurs", "HDMI vers HDMI", "longueur", "2", "resolution", "8K")),
                new P("Powerbank Anker 20 000 mAh 22,5 W", "powerbanks", "Anker", "390", 18, false,
                        "Batterie externe haute capacité avec charge rapide et deux sorties.",
                        "Rechargez votre smartphone jusqu'à quatre fois grâce à ses 20 000 mAh.",
                        List.of(new V("Standard", null, 14)),
                        Map.of("capacite_batterie", "20000", "puissance_charge", "22.5", "connecteurs", "USB-C, USB-A")),
                new P("Routeur TP-Link Archer AX55 Wi-Fi 6", "routeurs-wifi", "TP-Link", "990", 36, false,
                        "Wi-Fi 6 double bande jusqu'à 3 Gbit/s, OneMesh et contrôle parental.",
                        "Un Wi-Fi plus rapide et plus stable pour toute la maison, même avec de nombreux appareils connectés.",
                        List.of(new V("Standard", null, 6)),
                        Map.of("norme_wifi", "Wi-Fi 6", "debit", "AX3000 (3 Gbit/s)", "ports", "5")),
                new P("Clé USB SanDisk Ultra 128 Go", "cles-usb", "SanDisk", "120", 60, false,
                        "USB 3.2, jusqu'à 130 Mo/s en lecture.",
                        "Une clé rapide et fiable pour transporter vos fichiers.",
                        List.of(new V("Standard", null, 50)),
                        Map.of("capacite", "128 Go", "interface", "USB 3.2")),
                new P("Montre connectée Huawei Watch Fit 3", "montres-connectees", "Huawei", "1390", 12, false,
                        "Écran AMOLED 1,82\", suivi santé complet, jusqu'à 10 jours d'autonomie.",
                        "Fine et légère, la Watch Fit 3 suit votre activité, votre sommeil et votre fréquence cardiaque.",
                        List.of(new V("Noir", null, 5), new V("Rose", null, 3)),
                        Map.of("compatibilite", "Android, iOS", "autonomie", "240", "etancheite", "5 ATM", "taille_ecran", "1.82")));
    }
}
