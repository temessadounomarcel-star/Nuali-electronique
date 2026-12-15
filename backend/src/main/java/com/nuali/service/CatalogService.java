package com.nuali.service;

import com.nuali.config.CacheNames;
import com.nuali.dto.CatalogDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.entity.*;
import com.nuali.enums.AttributeType;
import com.nuali.exception.NotFoundException;
import com.nuali.mapper.ProductCardAssembler;
import com.nuali.repository.*;
import com.nuali.util.MediaUrls;
import com.nuali.util.Montants;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Catalogue public : arbre des catégories, marques, accueil, recherche filtrée, fiche produit. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogService {
    private static final int TAILLE_SECTION = 12;

    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final ProductRepository productRepository;
    private final AttributeValueRepository attributeValueRepository;
    private final PromotionRepository promotionRepository;
    private final BannerRepository bannerRepository;
    private final DeliveryZoneRepository zoneRepository;
    private final ProductCardAssembler cartes;
    private final PricingService pricing;
    private final EntityManager em;

    /** Paramètres de recherche du catalogue. */
    public record ProductSearch(String q, String category, List<String> brands, BigDecimal minPrice, BigDecimal maxPrice,
                                boolean inStock, boolean promo, Map<String, List<String>> attributes, String sort,
                                int page, int size) {}

    // ------------------------------------------------------------------ Catégories et marques

    @Cacheable(CacheNames.CATEGORIES)
    public List<CategoryNode> arbre() {
        List<Category> toutes = categoryRepository.findAllByOrderByPositionAscNameAsc().stream().filter(Category::isActive).toList();
        Map<Long, Long> compte = new HashMap<>();
        productRepository.compterParCategorie().forEach(r -> compte.put((Long) r[0], (Long) r[1]));
        Map<Long, List<Category>> enfants = toutes.stream().filter(c -> c.getParent() != null)
                .collect(Collectors.groupingBy(Category::parentId, LinkedHashMap::new, Collectors.toList()));
        Set<Long> actives = toutes.stream().map(Category::getId).collect(Collectors.toSet());
        return toutes.stream().filter(c -> c.getParent() == null || !actives.contains(c.parentId()))
                .filter(c -> c.getParent() == null)
                .map(c -> noeud(c, enfants, compte)).toList();
    }

    private CategoryNode noeud(Category c, Map<Long, List<Category>> enfants, Map<Long, Long> compte) {
        List<CategoryNode> fils = enfants.getOrDefault(c.getId(), List.of()).stream().map(e -> noeud(e, enfants, compte)).toList();
        long total = compte.getOrDefault(c.getId(), 0L) + fils.stream().mapToLong(CategoryNode::productCount).sum();
        return new CategoryNode(c.getId(), c.getName(), c.getSlug(), c.getIcon(),
                MediaUrls.url(MediaUrls.CATEGORIES, c.getImage()), c.getDescription(), total, fils);
    }

    public CategoryDetail categorie(String slug) {
        Category c = categoryRepository.findBySlug(slug).filter(Category::isActive)
                .orElseThrow(() -> new NotFoundException("Catégorie introuvable."));
        List<CategoryNode> enfants = trouverNoeud(arbre(), c.getId()).map(CategoryNode::children).orElse(List.of());
        return new CategoryDetail(c.getId(), c.getName(), c.getSlug(), c.getIcon(), MediaUrls.url(MediaUrls.CATEGORIES, c.getImage()),
                c.getDescription(), filAriane(c), enfants);
    }

    private static Optional<CategoryNode> trouverNoeud(List<CategoryNode> noeuds, Long id) {
        for (CategoryNode n : noeuds) {
            if (n.id().equals(id)) {
                return Optional.of(n);
            }
            Optional<CategoryNode> r = trouverNoeud(n.children(), id);
            if (r.isPresent()) {
                return r;
            }
        }
        return Optional.empty();
    }

    public static List<CategoryRef> filAriane(Category c) {
        LinkedList<CategoryRef> chemin = new LinkedList<>();
        for (Category x = c; x != null; x = x.getParent()) {
            chemin.addFirst(new CategoryRef(x.getId(), x.getName(), x.getSlug()));
        }
        return chemin;
    }

    /** Identifiants de la catégorie et de toutes ses descendantes actives. */
    Set<Long> descendantes(String slug) {
        Category racine = categoryRepository.findBySlug(slug).filter(Category::isActive)
                .orElseThrow(() -> new NotFoundException("Catégorie introuvable."));
        Map<Long, List<Long>> enfants = new HashMap<>();
        categoryRepository.findAll().stream().filter(c -> c.getParent() != null && c.isActive())
                .forEach(c -> enfants.computeIfAbsent(c.parentId(), k -> new ArrayList<>()).add(c.getId()));
        Set<Long> ids = new LinkedHashSet<>();
        Deque<Long> pile = new ArrayDeque<>(List.of(racine.getId()));
        while (!pile.isEmpty()) {
            Long id = pile.pop();
            if (ids.add(id)) {
                pile.addAll(enfants.getOrDefault(id, List.of()));
            }
        }
        return ids;
    }

    @Cacheable(CacheNames.BRANDS)
    public List<BrandDto> marques() {
        Map<Long, Long> compte = new HashMap<>();
        productRepository.compterParMarque().forEach(r -> compte.put((Long) r[0], (Long) r[1]));
        return brandRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(b -> marque(b, compte.getOrDefault(b.getId(), 0L))).toList();
    }

    public static BrandDto marque(Brand b, long nombre) {
        return new BrandDto(b.getId(), b.getName(), b.getSlug(), MediaUrls.url(MediaUrls.MARQUES, b.getLogo()),
                b.getDescription(), b.getWebsite(), nombre);
    }

    @Cacheable(CacheNames.ZONES)
    public List<ZoneDto> zones() {
        return zoneRepository.findByActiveTrueOrderByPositionAscNameAsc().stream()
                .map(z -> new ZoneDto(z.getId(), z.getName(), z.getFee(), z.getDelayLabel())).toList();
    }

    // ------------------------------------------------------------------ Accueil

    @Cacheable(CacheNames.HOME)
    public HomeData accueil() {
        PageRequest section = PageRequest.of(0, TAILLE_SECTION);
        List<Long> enPromo = promotionRepository.produitsEnPromotion(Instant.now());
        List<Product> promos = enPromo.isEmpty() ? List.of()
                : productRepository.findAll(Specification.allOf(ProductSpecs.visibles(), ProductSpecs.parmi(enPromo)),
                        PageRequest.of(0, TAILLE_SECTION, Sort.by(Sort.Direction.DESC, "soldCount"))).getContent();
        List<Product> meilleures = productRepository.meilleuresVentes(section);
        if (meilleures.isEmpty()) {
            meilleures = productRepository.vedettes(section);
        }
        List<BrandDto> marques = brandRepository.findByActiveTrueOrderByNameAsc().stream()
                .filter(Brand::isFeatured).map(b -> marque(b, 0)).toList();
        return new HomeData(
                bannerRepository.findByActiveTrueOrderByPositionAscIdAsc().stream()
                        .map(b -> new BannerDto(b.getId(), b.getTitle(), b.getSubtitle(), MediaUrls.url(MediaUrls.BANNIERES, b.getImage()),
                                b.getLinkUrl(), b.getLinkLabel())).toList(),
                arbre(),
                cartes.cartes(productRepository.vedettes(section)),
                cartes.cartes(productRepository.nouveautes(section)),
                cartes.cartes(meilleures),
                cartes.cartes(promos),
                marques);
    }

    // ------------------------------------------------------------------ Recherche

    public PageResponse<ProductCard> rechercher(ProductSearch s) {
        Specification<Product> spec = Specification.allOf(base(s), ProductSpecs.marques(s.brands()),
                ProductSpecs.prix(s.minPrice(), s.maxPrice()), ProductSpecs.caracteristiques(s.attributes()));
        int taille = Math.min(Math.max(s.size(), 1), 60);
        Page<Product> page = productRepository.findAll(spec, PageRequest.of(Math.max(s.page(), 0), taille, tri(s.sort())));
        List<ProductCard> contenu = cartes.cartes(page.getContent());
        return new PageResponse<>(contenu, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** Filtres communs à la recherche et aux facettes (texte, catégorie, disponibilité, promotion). */
    private Specification<Product> base(ProductSearch s) {
        List<Specification<Product>> specs = new ArrayList<>();
        specs.add(ProductSpecs.visibles());
        specs.add(ProductSpecs.texte(s.q()));
        if (s.category() != null && !s.category().isBlank()) {
            specs.add(ProductSpecs.categories(descendantes(s.category())));
        }
        if (s.inStock()) {
            specs.add(ProductSpecs.enStock());
        }
        if (s.promo()) {
            specs.add(ProductSpecs.parmi(promotionRepository.produitsEnPromotion(Instant.now())));
        }
        return Specification.allOf(specs.stream().filter(Objects::nonNull).toList());
    }

    static Sort tri(String tri) {
        return switch (tri == null ? "" : tri) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"));
            case "newest" -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
            case "popular" -> Sort.by(Sort.Order.desc("soldCount"), Sort.Order.desc("id"));
            case "rating" -> Sort.by(Sort.Order.desc("ratingAvg"), Sort.Order.desc("ratingCount"), Sort.Order.desc("id"));
            case "name" -> Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id"));
            default -> Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("soldCount"), Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
    }

    /** Facettes calculées sur les résultats avant filtres de marque, de prix et de caractéristiques. */
    public Facets facettes(ProductSearch s) {
        List<Long> ids = identifiants(base(s));
        if (ids.isEmpty()) {
            return new Facets(List.of(), null, null, List.of(), 0);
        }
        List<Product> produits = productRepository.findAllById(ids);
        Map<Brand, Long> parMarque = produits.stream().filter(p -> p.getBrand() != null)
                .collect(Collectors.groupingBy(Product::getBrand, Collectors.counting()));
        List<FacetBrand> marques = parMarque.entrySet().stream()
                .map(e -> new FacetBrand(e.getKey().getSlug(), e.getKey().getName(), e.getValue()))
                .sorted(Comparator.comparing(FacetBrand::name, String.CASE_INSENSITIVE_ORDER)).toList();
        BigDecimal min = produits.stream().map(Product::getPrice).min(Comparator.naturalOrder()).orElse(null);
        BigDecimal max = produits.stream().map(Product::getPrice).max(Comparator.naturalOrder()).orElse(null);
        Map<String, FacetAttribute> attributs = new LinkedHashMap<>();
        for (Object[] r : attributeValueRepository.facettes(ids)) {
            String code = (String) r[0];
            FacetAttribute f = attributs.computeIfAbsent(code, k -> new FacetAttribute(code, (String) r[1], (String) r[2], new ArrayList<>()));
            f.values().add(new FacetValue((String) r[3], libelle((AttributeType) r[5], (String) r[2], (String) r[3]), (Long) r[4]));
        }
        attributs.values().forEach(f -> f.values().sort(Comparator.comparing(v -> cleTri(v.value()))));
        List<FacetAttribute> utiles = attributs.values().stream().filter(f -> !f.values().isEmpty()).toList();
        return new Facets(marques, min, max, utiles, ids.size());
    }

    /** Tri naturel des valeurs : « 8 Go » avant « 16 Go », « 512 Go » avant « 1 To ». */
    static String cleTri(String valeur) {
        String v = valeur.strip();
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^(\\d+(?:[.,]\\d+)?)\\s*(.*)$").matcher(v);
        if (!m.matches()) {
            return "~" + v.toLowerCase();
        }
        double n = Double.parseDouble(m.group(1).replace(',', '.'));
        String unite = m.group(2).toLowerCase();
        if (unite.startsWith("to")) {
            n *= 1024;
        }
        return String.format(Locale.ROOT, "%015.3f", n);
    }

    private List<Long> identifiants(Specification<Product> spec) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Long> q = cb.createQuery(Long.class);
        Root<Product> root = q.from(Product.class);
        q.select(root.get("id")).where(spec.toPredicate(root, q, cb));
        return em.createQuery(q).setMaxResults(5000).getResultList();
    }

    public Suggestions suggestions(String q) {
        if (q == null || q.strip().length() < 2) {
            return new Suggestions(List.of(), List.of(), List.of());
        }
        String motif = q.strip().toLowerCase();
        List<ProductCard> produits = rechercher(new ProductSearch(q, null, null, null, null, false, false, null, null, 0, 6)).content();
        List<CategoryRef> categories = categoryRepository.findAllByOrderByPositionAscNameAsc().stream()
                .filter(c -> c.isActive() && c.getName().toLowerCase().contains(motif)).limit(4)
                .map(c -> new CategoryRef(c.getId(), c.getName(), c.getSlug())).toList();
        List<BrandDto> marques = brandRepository.findByActiveTrueOrderByNameAsc().stream()
                .filter(b -> b.getName().toLowerCase().contains(motif)).limit(4).map(b -> marque(b, 0)).toList();
        return new Suggestions(produits, categories, marques);
    }

    // ------------------------------------------------------------------ Fiche produit

    public ProductDetail produit(String slug) {
        Product p = productRepository.findBySlug(slug).filter(x -> x.isActive() && x.getCategory().isActive())
                .orElseThrow(() -> new NotFoundException("Produit introuvable ou retiré de la vente."));
        Promotion promo = pricing.promotions(List.of(p.getId())).get(p.getId());
        List<ProductVariant> actives = p.variantesActives();
        List<VariantDto> variantes = actives.stream().map(v -> {
            BigDecimal prix = v.prixEffectif();
            return new VariantDto(v.getId(), v.getName(), v.getSku(), MediaUrls.url(MediaUrls.PRODUITS, v.getImage()),
                    prix, PricingService.prixFinal(prix, promo),
                    v.quantite(), v.quantite() > 0);
        }).toList();
        BigDecimal prix = variantes.stream().map(VariantDto::price).min(Comparator.naturalOrder()).orElse(p.getPrice());
        BigDecimal prixFinal = PricingService.prixFinal(prix, promo);
        int stock = variantes.stream().mapToInt(VariantDto::stock).sum();
        return new ProductDetail(p.getId(), p.getSlug(), p.getName(), p.getReference(), p.getShortDescription(),
                p.getDescription(), p.getBrand() == null ? null : marque(p.getBrand(), 0), filAriane(p.getCategory()),
                p.getImages().stream().map(i -> new ImageDto(i.getId(), MediaUrls.url(MediaUrls.PRODUITS, i.getFileName()),
                        i.getAlt() == null ? p.getName() : i.getAlt())).toList(),
                p.getDescriptionImages().stream().map(i -> new ImageDto(i.getId(), MediaUrls.url(MediaUrls.PRODUITS, i.getFileName()),
                        i.getAlt() == null ? p.getName() : i.getAlt())).toList(),
                variantes, caracteristiques(p), prix, prixFinal, Montants.pourcentageRemise(prix, prixFinal),
                prixFinal.compareTo(prix) < 0 ? PricingService.info(promo) : null, p.getWarrantyMonths(), stock > 0, stock,
                p.getRatingAvg(), p.getRatingCount(), ProductCardAssembler.estNouveau(p));
    }

    /** Caractéristiques renseignées, dans l'ordre du modèle de la catégorie (puis des catégories parentes). */
    static List<SpecDto> caracteristiques(Product p) {
        Map<Long, Integer> ordre = new HashMap<>();
        int base = 0;
        for (Category c = p.getCategory(); c != null; c = c.getParent(), base += 1000) {
            for (CategoryAttribute ca : c.getAttributes()) {
                ordre.putIfAbsent(ca.getAttribute().getId(), base + ca.getPosition());
            }
        }
        return p.getAttributeValues().stream()
                .filter(v -> v.getValue() != null && !v.getValue().isBlank())
                .sorted(Comparator.comparing((AttributeValue v) -> ordre.getOrDefault(v.getAttribute().getId(), 100_000))
                        .thenComparing(v -> v.getAttribute().getName()))
                .map(v -> new SpecDto(v.getAttribute().getCode(), v.getAttribute().getName(), formater(v.getAttribute(), v.getValue())))
                .toList();
    }

    static String formater(Attribute a, String valeur) {
        return libelle(a.getType(), a.getUnit(), valeur);
    }

    static String libelle(AttributeType type, String unite, String valeur) {
        if (type == AttributeType.BOOLEAN) {
            return "true".equalsIgnoreCase(valeur) || "oui".equalsIgnoreCase(valeur) ? "Oui" : "Non";
        }
        if (unite != null && !unite.isBlank() && !valeur.toLowerCase().endsWith(unite.toLowerCase())) {
            return valeur + " " + unite;
        }
        return valeur;
    }

    public List<ProductCard> similaires(String slug) {
        Product p = productRepository.findBySlug(slug).orElseThrow(() -> new NotFoundException("Produit introuvable."));
        return cartes.cartes(productRepository.similaires(p.getId(), p.getCategory().getId(),
                p.getBrand() == null ? null : p.getBrand().getId(), PageRequest.of(0, TAILLE_SECTION)));
    }
}
