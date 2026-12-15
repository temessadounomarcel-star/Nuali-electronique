package com.nuali.service;

import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.AdminDtos.*;
import com.nuali.entity.Attribute;
import com.nuali.entity.Category;
import com.nuali.entity.CategoryAttribute;
import com.nuali.exception.BusinessException;
import com.nuali.exception.ConflictException;
import com.nuali.exception.NotFoundException;
import com.nuali.repository.AttributeRepository;
import com.nuali.repository.CategoryRepository;
import com.nuali.repository.ProductRepository;
import com.nuali.util.MediaUrls;
import com.nuali.util.Slugs;
import com.nuali.util.Textes;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** Arbre des catégories (ajout, modification, suppression, réorganisation) et modèle de caractéristiques. */
@Service
@RequiredArgsConstructor
@Transactional
public class CategoryAdminService {
    private final CategoryRepository categoryRepository;
    private final AttributeRepository attributeRepository;
    private final ProductRepository productRepository;
    private final FileStorageService fichiers;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<CategoryAdmin> arbre() {
        List<Category> toutes = categoryRepository.findAllByOrderByPositionAscNameAsc();
        Map<Long, Long> compte = new HashMap<>();
        productRepository.compterParCategorie().forEach(r -> compte.put((Long) r[0], (Long) r[1]));
        Map<Long, List<Category>> enfants = toutes.stream().filter(c -> c.getParent() != null)
                .collect(Collectors.groupingBy(Category::parentId, LinkedHashMap::new, Collectors.toList()));
        return toutes.stream().filter(c -> c.getParent() == null).map(c -> noeud(c, enfants, compte)).toList();
    }

    private CategoryAdmin noeud(Category c, Map<Long, List<Category>> enfants, Map<Long, Long> compte) {
        return new CategoryAdmin(c.getId(), c.parentId(), c.getName(), c.getSlug(), c.getDescription(),
                MediaUrls.url(MediaUrls.CATEGORIES, c.getImage()), c.getIcon(), c.getPosition(), c.isActive(),
                compte.getOrDefault(c.getId(), 0L),
                enfants.getOrDefault(c.getId(), List.of()).stream().map(e -> noeud(e, enfants, compte)).toList());
    }

    public CategoryAdmin creer(CategoryRequest r, MultipartFile image) {
        Category c = new Category();
        remplir(c, r);
        if (image != null && !image.isEmpty()) {
            c.setImage(fichiers.enregistrerImage(image, MediaUrls.CATEGORIES));
        }
        categoryRepository.save(c);
        audit.journaliser("CATEGORIE_CREEE", "category", c.getId(), c.getName());
        evictor.catalogue();
        return noeud(c, Map.of(), Map.of());
    }

    public CategoryAdmin modifier(Long id, CategoryRequest r, MultipartFile image) {
        Category c = trouver(id);
        remplir(c, r);
        if ((image != null && !image.isEmpty()) || r.removeImage()) {
            String ancienne = c.getImage();
            c.setImage(image != null && !image.isEmpty() ? fichiers.enregistrerImage(image, MediaUrls.CATEGORIES) : null);
            fichiers.supprimer(MediaUrls.CATEGORIES, ancienne);
        }
        audit.journaliser("CATEGORIE_MODIFIEE", "category", c.getId(), c.getName());
        evictor.catalogue();
        return noeud(c, Map.of(), Map.of());
    }

    private void remplir(Category c, CategoryRequest r) {
        Category parent = null;
        if (r.parentId() != null) {
            parent = trouver(r.parentId());
            for (Category x = parent; x != null; x = x.getParent()) {
                if (c.getId() != null && x.getId().equals(c.getId())) {
                    throw new BusinessException("PARENT_INVALIDE", "Une catégorie ne peut pas être rangée dans elle-même ou dans une de ses sous-catégories.");
                }
            }
        }
        c.setParent(parent);
        c.setName(Textes.nettoyer(r.name()));
        String voulu = r.slug() == null || r.slug().isBlank() ? null : r.slug().strip();
        if (voulu == null) {
            if (c.getSlug() == null) {
                c.setSlug(Slugs.unique(r.name(), categoryRepository::existsBySlug));
            }
        } else if (!voulu.equals(c.getSlug())) {
            if (categoryRepository.existsBySlug(voulu)) {
                throw new ConflictException("SLUG_UTILISE", "Cet identifiant d'URL est déjà utilisé.");
            }
            c.setSlug(voulu);
        }
        c.setDescription(Textes.multiligne(r.description()));
        c.setIcon(Textes.nettoyer(r.icon()));
        c.setPosition(r.position());
        c.setActive(r.active());
    }

    public void supprimer(Long id) {
        Category c = trouver(id);
        if (categoryRepository.countByParentId(id) > 0) {
            throw new BusinessException("CATEGORIE_NON_VIDE", "Supprimez ou déplacez d'abord ses sous-catégories.");
        }
        long produits = productRepository.countByCategoryId(id) + productRepository.countParCategorieSecondaire(id);
        if (produits > 0) {
            throw new BusinessException("CATEGORIE_NON_VIDE", produits + " produit(s) utilisent cette catégorie : "
                    + "déplacez-les ou désactivez la catégorie.");
        }
        categoryRepository.delete(c);
        fichiers.supprimer(MediaUrls.CATEGORIES, c.getImage());
        audit.journaliser("CATEGORIE_SUPPRIMEE", "category", id, c.getName());
        evictor.catalogue();
    }

    /** Nouvel ordre des catégories d'un même parent (position = rang dans la liste). */
    public void reordonner(ReorderRequest r) {
        List<Category> freres = r.parentId() == null ? categoryRepository.findByParentIsNullOrderByPositionAscNameAsc()
                : categoryRepository.findByParentIdOrderByPositionAscNameAsc(r.parentId());
        Map<Long, Category> parId = freres.stream().collect(Collectors.toMap(Category::getId, c -> c));
        if (!parId.keySet().equals(new HashSet<>(r.ids()))) {
            throw new BusinessException("ORDRE_INVALIDE", "La liste ne correspond pas aux catégories de ce niveau.");
        }
        for (int i = 0; i < r.ids().size(); i++) {
            parId.get(r.ids().get(i)).setPosition(i + 1);
        }
        audit.journaliser("CATEGORIES_REORDONNEES", "category", r.parentId(), null);
        evictor.catalogue();
    }

    // ------------------------------------------------------------------ Modèle de caractéristiques

    /** Caractéristiques applicables : celles de la catégorie puis celles héritées des catégories parentes. */
    @Transactional(readOnly = true)
    public List<CategoryAttributeDto> modele(Long categoryId) {
        Category c = trouver(categoryId);
        List<CategoryAttributeDto> resultat = new ArrayList<>();
        Set<Long> vus = new HashSet<>();
        for (Category x = c; x != null; x = x.getParent()) {
            String herite = x == c ? null : x.getName();
            for (CategoryAttribute ca : x.getAttributes()) {
                Attribute a = ca.getAttribute();
                if (vus.add(a.getId())) {
                    resultat.add(new CategoryAttributeDto(a.getId(), a.getCode(), a.getName(), a.getType(), a.getUnit(),
                            a.optionsListe(), ca.getPosition(), ca.isRequired(), herite));
                }
            }
        }
        return resultat;
    }

    public List<CategoryAttributeDto> definirModele(Long categoryId, CategoryAttributesRequest r) {
        Category c = trouver(categoryId);
        Map<Long, CategoryAttributeItem> voulus = new LinkedHashMap<>();
        r.items().forEach(i -> voulus.put(i.attributeId(), i));
        c.getAttributes().removeIf(ca -> !voulus.containsKey(ca.getAttribute().getId()));
        categoryRepository.flush();
        for (CategoryAttributeItem i : voulus.values()) {
            Optional<CategoryAttribute> existant = c.getAttributes().stream()
                    .filter(ca -> ca.getAttribute().getId().equals(i.attributeId())).findFirst();
            if (existant.isPresent()) {
                existant.get().setPosition(i.position());
                existant.get().setRequired(i.required());
            } else {
                Attribute a = attributeRepository.findById(i.attributeId())
                        .orElseThrow(() -> new NotFoundException("Caractéristique introuvable."));
                c.getAttributes().add(new CategoryAttribute(c, a, i.position(), i.required()));
            }
        }
        audit.journaliser("CATEGORIE_CARACTERISTIQUES", "category", c.getId(), c.getName() + " : " + voulus.size() + " caractéristique(s)");
        evictor.catalogue();
        categoryRepository.flush();
        return modele(categoryId);
    }

    private Category trouver(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> new NotFoundException("Catégorie introuvable."));
    }
}
