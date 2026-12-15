package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.*;
import com.nuali.dto.CatalogDtos.ImageDto;
import com.nuali.dto.PageResponse;
import com.nuali.entity.*;
import com.nuali.enums.StockMovementType;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.*;
import com.nuali.util.ApresCommit;
import com.nuali.util.Jetons;
import com.nuali.util.MediaUrls;
import com.nuali.util.Montants;
import com.nuali.util.Slugs;
import com.nuali.util.Textes;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Gestion des produits : fiche, prix, catégories, marque, variantes (avec stock initial), caractéristiques
 * techniques contrôlées selon leur type, photos. Un produit déjà commandé n'est jamais supprimé : il est désactivé.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ProductAdminService {
    private static final int MAX_IMAGES = 12;
    private static final int MAX_IMAGES_DESCRIPTION = 20;

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductImageRepository imageRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final AttributeRepository attributeRepository;
    private final OrderItemRepository orderItemRepository;
    private final CategoryAdminService categoryAdmin;
    private final StockService stockService;
    private final FileStorageService fichiers;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    // ------------------------------------------------------------------ Consultation

    @Transactional(readOnly = true)
    public PageResponse<ProductAdminRow> liste(String q, Long categoryId, Long brandId, Boolean actif, String tri, int page, int size) {
        List<Specification<Product>> specs = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            String motif = "%" + q.strip().toLowerCase() + "%";
            specs.add((root, query, cb) -> cb.or(cb.like(cb.lower(root.get("name")), motif),
                    cb.like(cb.lower(root.get("reference")), motif)));
        }
        if (categoryId != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId));
        }
        if (brandId != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("brand").get("id"), brandId));
        }
        if (actif != null) {
            specs.add((root, query, cb) -> cb.equal(root.get("active"), actif));
        }
        Sort ordre = switch (tri == null ? "" : tri) {
            case "name" -> Sort.by("name");
            case "price_asc" -> Sort.by("price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "sales" -> Sort.by(Sort.Direction.DESC, "soldCount");
            default -> Sort.by(Sort.Direction.DESC, "updatedAt");
        };
        Page<Product> res = productRepository.findAll(Specification.allOf(specs), PageRequest.of(page, size, ordre.and(Sort.by("id"))));
        return PageResponse.of(res, p -> {
            int stock = p.getVariants().stream().filter(ProductVariant::isActive).mapToInt(ProductVariant::quantite).sum();
            return new ProductAdminRow(p.getId(), p.getReference(), p.getName(), p.getSlug(),
                    MediaUrls.url(MediaUrls.PRODUITS, p.imagePrincipale()), p.getBrand() == null ? null : p.getBrand().getName(),
                    p.getCategory().getName(), p.getPrice(), p.isActive(), p.isFeatured(), stock, p.getVariants().size(),
                    p.getSoldCount(), StockService.statut(stock, p.getLowStockThreshold()));
        });
    }

    @Transactional(readOnly = true)
    public ProductAdminDetail detail(Long id) {
        return dto(trouver(id));
    }

    // ------------------------------------------------------------------ Création / modification

    public ProductAdminDetail creer(ProductRequest r) {
        Product p = new Product();
        p.setReference(reference(r.reference(), null));
        p.setSlug(Slugs.unique(r.name(), productRepository::existsBySlug));
        remplir(p, r);
        Map<ProductVariant, Integer> stocksInitiaux = synchroniserVariantes(p, r.variants());
        synchroniserCaracteristiques(p, r.attributes());
        productRepository.saveAndFlush(p);
        stocksInitiaux.forEach((v, q) -> stockService.mouvement(v.getId(), StockMovementType.IN, q, "Stock initial", null));
        audit.journaliser("PRODUIT_CREE", "product", p.getId(), p.getReference() + " — " + p.getName() + " — " + p.getPrice());
        evictor.catalogue();
        return dto(p);
    }

    public ProductAdminDetail modifier(Long id, ProductRequest r) {
        Product p = trouver(id);
        BigDecimal ancienPrix = p.getPrice();
        p.setReference(reference(r.reference(), p));
        remplir(p, r);
        Map<ProductVariant, Integer> stocksInitiaux = synchroniserVariantes(p, r.variants());
        synchroniserCaracteristiques(p, r.attributes());
        productRepository.saveAndFlush(p);
        stocksInitiaux.forEach((v, q) -> stockService.mouvement(v.getId(), StockMovementType.IN, q, "Stock initial", null));
        audit.journaliser("PRODUIT_MODIFIE", "product", p.getId(), p.getReference() + " — " + p.getName()
                + (ancienPrix.compareTo(p.getPrice()) != 0 ? " — prix " + ancienPrix + " → " + p.getPrice() : ""));
        evictor.catalogue();
        return dto(p);
    }

    private String reference(String voulue, Product p) {
        String ref = voulue == null || voulue.isBlank() ? null : voulue.strip().toUpperCase();
        if (ref == null) {
            if (p != null) {
                return p.getReference();
            }
            do {
                ref = "NE-" + Jetons.code(6);
            } while (productRepository.existsByReference(ref));
            return ref;
        }
        boolean prise = p == null ? productRepository.existsByReference(ref) : productRepository.existsByReferenceAndIdNot(ref, p.getId());
        if (prise) {
            throw new ConflictException("REFERENCE_UTILISEE", "Cette référence est déjà attribuée à un autre produit.");
        }
        return ref;
    }

    private void remplir(Product p, ProductRequest r) {
        p.setName(Textes.nettoyer(r.name()));
        p.setShortDescription(Textes.nettoyer(r.shortDescription()));
        p.setDescription(Textes.multiligne(r.description()));
        p.setBrand(r.brandId() == null ? null : brandRepository.findById(r.brandId())
                .orElseThrow(() -> new BusinessException("MARQUE_INVALIDE", "Marque introuvable.")));
        p.setCategory(categoryRepository.findById(r.categoryId())
                .orElseThrow(() -> new BusinessException("CATEGORIE_INVALIDE", "Catégorie introuvable.")));
        Set<Long> extras = new LinkedHashSet<>(r.extraCategoryIds() == null ? List.of() : r.extraCategoryIds());
        extras.remove(r.categoryId());
        p.getExtraCategories().clear();
        p.getExtraCategories().addAll(categoryRepository.findAllById(extras));
        p.setPrice(Montants.arrondir(r.price()));
        p.setWarrantyMonths(r.warrantyMonths());
        p.setLowStockThreshold(r.lowStockThreshold());
        p.setFeatured(r.featured());
        p.setActive(r.active());
    }

    /**
     * Met les variantes en conformité avec la demande. Renvoie les nouvelles variantes et leur stock initial
     * (enregistré après la sauvegarde, sous forme de mouvement d'entrée).
     */
    private Map<ProductVariant, Integer> synchroniserVariantes(Product p, List<VariantRequest> demandes) {
        Set<String> noms = new HashSet<>();
        for (VariantRequest v : demandes) {
            if (!noms.add(v.name().strip().toLowerCase())) {
                throw new BusinessException("VARIANTE_EN_DOUBLE", "Deux variantes portent le nom « " + v.name().strip() + " ».");
            }
        }
        Map<Long, ProductVariant> existantes = p.getVariants().stream().filter(v -> v.getId() != null)
                .collect(Collectors.toMap(ProductVariant::getId, v -> v));
        Set<Long> gardees = demandes.stream().map(VariantRequest::id).filter(Objects::nonNull).collect(Collectors.toSet());
        if (!existantes.keySet().containsAll(gardees)) {
            throw new BusinessException("VARIANTE_INVALIDE", "Une variante n'appartient pas à ce produit.");
        }
        // Variantes retirées : supprimées si jamais commandées, sinon désactivées (historique des commandes).
        List<String> imagesRetirees = new ArrayList<>();
        for (ProductVariant v : new ArrayList<>(p.getVariants())) {
            if (v.getId() != null && !gardees.contains(v.getId())) {
                if (orderItemRepository.existsByVariantId(v.getId())) {
                    v.setActive(false);
                    v.setPosition(999);
                } else {
                    if (v.getImage() != null) {
                        imagesRetirees.add(v.getImage());
                    }
                    p.getVariants().remove(v);
                }
            }
        }
        productRepository.flush();
        supprimerApresCommit(imagesRetirees);
        Map<ProductVariant, Integer> nouvelles = new LinkedHashMap<>();
        Set<String> skus = new HashSet<>();
        for (int i = 0; i < demandes.size(); i++) {
            VariantRequest d = demandes.get(i);
            ProductVariant v = d.id() == null ? new ProductVariant() : existantes.get(d.id());
            v.setName(d.name().strip());
            v.setPrice(d.price() == null ? null : Montants.arrondir(d.price()));
            v.setActive(d.active());
            v.setPosition(i);
            String sku = d.sku() == null || d.sku().isBlank() ? (v.getSku() != null ? v.getSku() : genererSku(p, v.getName(), skus))
                    : d.sku().strip().toUpperCase();
            boolean pris = v.getId() == null ? variantRepository.existsBySku(sku) : variantRepository.existsBySkuAndIdNot(sku, v.getId());
            if (pris || !skus.add(sku)) {
                throw new ConflictException("SKU_UTILISE", "Le SKU « " + sku + " » est déjà utilisé.");
            }
            v.setSku(sku);
            if (v.getId() == null) {
                v.setProduct(p);
                v.setInventory(new Inventory(v, 0));
                p.getVariants().add(v);
                if (d.initialStock() != null && d.initialStock() > 0) {
                    nouvelles.put(v, d.initialStock());
                }
            }
        }
        if (p.getVariants().stream().noneMatch(ProductVariant::isActive) && p.isActive()) {
            throw new BusinessException("AUCUNE_VARIANTE_ACTIVE", "Un produit en vente doit avoir au moins une variante active.");
        }
        return nouvelles;
    }

    private String genererSku(Product p, String nom, Set<String> dejaPris) {
        String base = p.getReference() + (ProductVariant.STANDARD.equalsIgnoreCase(nom) ? ""
                : "-" + Slugs.slugifier(nom).toUpperCase().replace("-", ""));
        if (base.length() > 50) {
            base = base.substring(0, 50);
        }
        String sku = base;
        for (int n = 2; variantRepository.existsBySku(sku) || dejaPris.contains(sku); n++) {
            sku = base + "-" + n;
        }
        return sku;
    }

    /** Valeurs des caractéristiques : contrôlées selon le type (nombre, oui/non, liste de choix). */
    private void synchroniserCaracteristiques(Product p, List<AttributeValueRequest> valeurs) {
        Map<Long, String> voulues = new LinkedHashMap<>();
        if (valeurs != null) {
            valeurs.stream().filter(v -> v.value() != null && !v.value().isBlank())
                    .forEach(v -> voulues.put(v.attributeId(), v.value().strip()));
        }
        Map<Long, Attribute> attributs = new HashMap<>();
        attributeRepository.findAllById(voulues.keySet()).forEach(a -> attributs.put(a.getId(), a));
        for (var e : voulues.entrySet()) {
            Attribute a = attributs.get(e.getKey());
            if (a == null) {
                throw new BusinessException("CARACTERISTIQUE_INVALIDE", "Caractéristique inconnue.");
            }
            e.setValue(valider(a, e.getValue()));
        }
        categoryAdmin.modele(p.getCategory().getId()).stream().filter(m -> m.required() && !voulues.containsKey(m.attributeId()))
                .findFirst().ifPresent(m -> {
                    throw new BusinessException("CARACTERISTIQUE_REQUISE", "La caractéristique « " + m.name() + " » est obligatoire.");
                });
        p.getAttributeValues().removeIf(v -> !voulues.containsKey(v.getAttribute().getId()));
        for (var e : voulues.entrySet()) {
            p.getAttributeValues().stream().filter(v -> v.getAttribute().getId().equals(e.getKey())).findFirst()
                    .ifPresentOrElse(v -> v.setValue(e.getValue()),
                            () -> p.getAttributeValues().add(new AttributeValue(p, attributs.get(e.getKey()), e.getValue())));
        }
    }

    static String valider(Attribute a, String valeur) {
        String v = valeur.strip();
        if (v.length() > 255) {
            throw new BusinessException("CARACTERISTIQUE_INVALIDE", a.getName() + " : 255 caractères maximum.");
        }
        return switch (a.getType()) {
            case NUMBER -> {
                String n = v.replace(',', '.');
                if (!n.matches("^-?\\d+(\\.\\d+)?$")) {
                    throw new BusinessException("CARACTERISTIQUE_INVALIDE", a.getName() + " : nombre attendu.");
                }
                yield n.contains(".") ? n.replaceAll("0+$", "").replaceAll("\\.$", "") : n;
            }
            case BOOLEAN -> {
                if (!Set.of("true", "false", "oui", "non").contains(v.toLowerCase())) {
                    throw new BusinessException("CARACTERISTIQUE_INVALIDE", a.getName() + " : oui ou non attendu.");
                }
                yield v.equalsIgnoreCase("true") || v.equalsIgnoreCase("oui") ? "true" : "false";
            }
            case SELECT -> {
                yield a.optionsListe().stream().filter(o -> o.equalsIgnoreCase(v)).findFirst().orElseThrow(() ->
                        new BusinessException("CARACTERISTIQUE_INVALIDE", a.getName() + " : choisissez une valeur de la liste."));
            }
            case TEXT -> v;
        };
    }

    // ------------------------------------------------------------------ Activation, suppression

    public ProductAdminDetail activer(Long id, boolean actif) {
        Product p = trouver(id);
        if (actif && p.getVariants().stream().noneMatch(ProductVariant::isActive)) {
            throw new BusinessException("AUCUNE_VARIANTE_ACTIVE", "Activez d'abord au moins une variante.");
        }
        p.setActive(actif);
        audit.journaliser(actif ? "PRODUIT_ACTIVE" : "PRODUIT_DESACTIVE", "product", id, p.getName());
        evictor.catalogue();
        return dto(p);
    }

    /** @return vrai si le produit a été supprimé, faux s'il a seulement été désactivé (déjà commandé) */
    public boolean supprimer(Long id) {
        Product p = trouver(id);
        if (orderItemRepository.existsByProductId(id)) {
            p.setActive(false);
            audit.journaliser("PRODUIT_DESACTIVE", "product", id, p.getName() + " (déjà commandé : conservé pour l'historique)");
            evictor.catalogue();
            return false;
        }
        List<String> images = new ArrayList<>(p.getImages().stream().map(ProductImage::getFileName).toList());
        p.getDescriptionImages().forEach(i -> images.add(i.getFileName()));
        p.getVariants().stream().map(ProductVariant::getImage).filter(Objects::nonNull).forEach(images::add);
        productRepository.delete(p);
        productRepository.flush();
        supprimerApresCommit(images);
        audit.journaliser("PRODUIT_SUPPRIME", "product", id, p.getReference() + " — " + p.getName());
        evictor.catalogue();
        return true;
    }

    // ------------------------------------------------------------------ Photos

    public List<ImageDto> ajouterImages(Long id, List<MultipartFile> fichiersRecus) {
        Product p = trouver(id);
        if (fichiersRecus == null || fichiersRecus.isEmpty()) {
            throw new BusinessException("FICHIER_VIDE", "Aucune image reçue.");
        }
        if (p.getImages().size() + fichiersRecus.size() > MAX_IMAGES) {
            throw new BusinessException("TROP_D_IMAGES", MAX_IMAGES + " photos maximum par produit.");
        }
        int position = p.getImages().stream().mapToInt(ProductImage::getPosition).max().orElse(-1) + 1;
        List<String> enregistres = new ArrayList<>();
        try {
            for (MultipartFile f : fichiersRecus) {
                String nom = fichiers.enregistrerImage(f, MediaUrls.PRODUITS);
                enregistres.add(nom);
                p.getImages().add(new ProductImage(p, nom, position++));
            }
        } catch (RuntimeException e) {
            enregistres.forEach(n -> fichiers.supprimer(MediaUrls.PRODUITS, n));
            throw e;
        }
        productRepository.saveAndFlush(p);
        audit.journaliser("PRODUIT_PHOTOS", "product", id, fichiersRecus.size() + " photo(s) ajoutée(s)");
        evictor.catalogue();
        return images(p);
    }

    public List<ImageDto> supprimerImage(Long id, Long imageId) {
        Product p = trouver(id);
        ProductImage img = p.getImages().stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Photo introuvable."));
        p.getImages().remove(img);
        productRepository.flush();
        fichiers.supprimer(MediaUrls.PRODUITS, img.getFileName());
        evictor.catalogue();
        return images(p);
    }

    /** La première photo de la liste devient la photo principale. */
    public List<ImageDto> ordonnerImages(Long id, List<Long> ids) {
        Product p = trouver(id);
        Map<Long, ProductImage> parId = p.getImages().stream().collect(Collectors.toMap(ProductImage::getId, i -> i));
        if (!parId.keySet().equals(new HashSet<>(ids))) {
            throw new BusinessException("ORDRE_INVALIDE", "La liste des photos ne correspond pas.");
        }
        for (int i = 0; i < ids.size(); i++) {
            parId.get(ids.get(i)).setPosition(i);
        }
        p.getImages().sort(Comparator.comparingInt(ProductImage::getPosition));
        evictor.catalogue();
        return images(p);
    }

    // ------------------------------------------------------------------ Image d'une variante

    /** Remplace la photo propre à une variante (affichée dans le sélecteur de variantes, le panier, la commande). */
    public VariantAdmin imageVariante(Long id, Long variantId, MultipartFile fichier) {
        Product p = trouver(id);
        ProductVariant v = variante(p, variantId);
        String ancienne = v.getImage();
        String nom = fichiers.enregistrerImage(fichier, MediaUrls.PRODUITS);
        v.setImage(nom);
        try {
            productRepository.saveAndFlush(p);
        } catch (RuntimeException e) {
            fichiers.supprimer(MediaUrls.PRODUITS, nom);
            throw e;
        }
        supprimerApresCommit(ancienne == null ? List.of() : List.of(ancienne));
        audit.journaliser("PRODUIT_PHOTOS", "product", id, "Photo de la variante « " + v.getName() + " »");
        evictor.catalogue();
        return variante(v);
    }

    public VariantAdmin supprimerImageVariante(Long id, Long variantId) {
        Product p = trouver(id);
        ProductVariant v = variante(p, variantId);
        String ancienne = v.getImage();
        if (ancienne != null) {
            v.setImage(null);
            productRepository.flush();
            supprimerApresCommit(List.of(ancienne));
            evictor.catalogue();
        }
        return variante(v);
    }

    private static ProductVariant variante(Product p, Long variantId) {
        return p.getVariants().stream().filter(v -> v.getId().equals(variantId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Variante introuvable."));
    }

    // ------------------------------------------------------------------ Images de la description

    public List<ImageDto> ajouterImagesDescription(Long id, List<MultipartFile> fichiersRecus) {
        Product p = trouver(id);
        if (fichiersRecus == null || fichiersRecus.isEmpty()) {
            throw new BusinessException("FICHIER_VIDE", "Aucune image reçue.");
        }
        if (p.getDescriptionImages().size() + fichiersRecus.size() > MAX_IMAGES_DESCRIPTION) {
            throw new BusinessException("TROP_D_IMAGES", MAX_IMAGES_DESCRIPTION + " images de description maximum par produit.");
        }
        int position = p.getDescriptionImages().stream().mapToInt(ProductDescriptionImage::getPosition).max().orElse(-1) + 1;
        List<String> enregistres = new ArrayList<>();
        try {
            for (MultipartFile f : fichiersRecus) {
                String nom = fichiers.enregistrerImage(f, MediaUrls.PRODUITS);
                enregistres.add(nom);
                p.getDescriptionImages().add(new ProductDescriptionImage(p, nom, position++));
            }
            productRepository.saveAndFlush(p);
        } catch (RuntimeException e) {
            enregistres.forEach(n -> fichiers.supprimer(MediaUrls.PRODUITS, n));
            throw e;
        }
        audit.journaliser("PRODUIT_PHOTOS", "product", id, fichiersRecus.size() + " image(s) de description ajoutée(s)");
        evictor.catalogue();
        return imagesDescription(p);
    }

    public List<ImageDto> supprimerImageDescription(Long id, Long imageId) {
        Product p = trouver(id);
        ProductDescriptionImage img = p.getDescriptionImages().stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> new NotFoundException("Image introuvable."));
        p.getDescriptionImages().remove(img);
        productRepository.flush();
        supprimerApresCommit(List.of(img.getFileName()));
        evictor.catalogue();
        return imagesDescription(p);
    }

    public List<ImageDto> ordonnerImagesDescription(Long id, List<Long> ids) {
        Product p = trouver(id);
        Map<Long, ProductDescriptionImage> parId = p.getDescriptionImages().stream()
                .collect(Collectors.toMap(ProductDescriptionImage::getId, i -> i));
        if (!parId.keySet().equals(new HashSet<>(ids))) {
            throw new BusinessException("ORDRE_INVALIDE", "La liste des images ne correspond pas.");
        }
        for (int i = 0; i < ids.size(); i++) {
            parId.get(ids.get(i)).setPosition(i);
        }
        p.getDescriptionImages().sort(Comparator.comparingInt(ProductDescriptionImage::getPosition));
        evictor.catalogue();
        return imagesDescription(p);
    }

    /** Les fichiers ne sont effacés du disque qu'une fois la suppression en base validée. */
    private void supprimerApresCommit(List<String> noms) {
        if (!noms.isEmpty()) {
            List<String> copie = List.copyOf(noms);
            ApresCommit.executer(() -> copie.forEach(n -> fichiers.supprimer(MediaUrls.PRODUITS, n)));
        }
    }

    private Product trouver(Long id) {
        return productRepository.findById(id).orElseThrow(() -> new NotFoundException("Produit introuvable."));
    }

    private static List<ImageDto> images(Product p) {
        return p.getImages().stream().sorted(Comparator.comparingInt(ProductImage::getPosition))
                .map(i -> new ImageDto(i.getId(), MediaUrls.url(MediaUrls.PRODUITS, i.getFileName()), i.getAlt())).toList();
    }

    private static List<ImageDto> imagesDescription(Product p) {
        return p.getDescriptionImages().stream().sorted(Comparator.comparingInt(ProductDescriptionImage::getPosition))
                .map(i -> new ImageDto(i.getId(), MediaUrls.url(MediaUrls.PRODUITS, i.getFileName()), i.getAlt())).toList();
    }

    private static VariantAdmin variante(ProductVariant v) {
        return new VariantAdmin(v.getId(), v.getName(), v.getSku(), MediaUrls.url(MediaUrls.PRODUITS, v.getImage()), v.getPrice(),
                v.getPosition(), v.isActive(), v.quantite());
    }

    private ProductAdminDetail dto(Product p) {
        return new ProductAdminDetail(p.getId(), p.getReference(), p.getName(), p.getSlug(), p.getShortDescription(),
                p.getDescription(), p.getBrand() == null ? null : p.getBrand().getId(), p.getCategory().getId(),
                p.getExtraCategories().stream().map(Category::getId).sorted().toList(), p.getPrice(), p.getWarrantyMonths(),
                p.getLowStockThreshold(), p.isFeatured(), p.isActive(), images(p), imagesDescription(p),
                p.getVariants().stream().sorted(Comparator.comparingInt(ProductVariant::getPosition))
                        .map(ProductAdminService::variante).toList(),
                p.getAttributeValues().stream().map(v -> new AttributeValueDto(v.getAttribute().getId(), v.getValue())).toList(),
                p.getSoldCount(), p.getId() != null && orderItemRepository.existsByProductId(p.getId()),
                p.getCreatedAt(), p.getUpdatedAt());
    }
}
