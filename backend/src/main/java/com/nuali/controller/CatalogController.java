package com.nuali.controller;

import com.nuali.dto.CatalogDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.service.CatalogService;
import com.nuali.service.CatalogService.ProductSearch;
import com.nuali.service.ReviewService;
import com.nuali.service.SettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Catalogue (public)")
@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {
    private static final String PREFIXE_ATTRIBUT = "attr.";
    private final CatalogService catalog;
    private final ReviewService reviews;
    private final SettingsService settings;

    @Operation(summary = "Accueil : bannières, catégories, vedettes, nouveautés, meilleures ventes, promotions, marques")
    @GetMapping("/home")
    public HomeData home() {
        return catalog.accueil();
    }

    @Operation(summary = "Arbre des catégories actives (avec nombre de produits)")
    @GetMapping("/categories")
    public List<CategoryNode> categories() {
        return catalog.arbre();
    }

    @GetMapping("/categories/{slug}")
    public CategoryDetail category(@PathVariable String slug) {
        return catalog.categorie(slug);
    }

    @GetMapping("/brands")
    public List<BrandDto> brands() {
        return catalog.marques();
    }

    @Operation(summary = "Recherche filtrée et paginée. Filtres de caractéristiques : attr.<code>=valeur (répétable)")
    @GetMapping("/products")
    public PageResponse<ProductCard> products(@RequestParam MultiValueMap<String, String> params) {
        return catalog.rechercher(recherche(params));
    }

    @Operation(summary = "Facettes (marques, prix, caractéristiques) pour les filtres du catalogue")
    @GetMapping("/products/facets")
    public Facets facets(@RequestParam MultiValueMap<String, String> params) {
        return catalog.facettes(recherche(params));
    }

    @GetMapping("/products/{slug}")
    public ProductDetail product(@PathVariable String slug) {
        return catalog.produit(slug);
    }

    @GetMapping("/products/{slug}/similar")
    public List<ProductCard> similar(@PathVariable String slug) {
        return catalog.similaires(slug);
    }

    @GetMapping("/products/{slug}/reviews")
    public PageResponse<ReviewDto> productReviews(@PathVariable String slug, @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "5") int size) {
        return reviews.avisProduit(slug, Math.max(page, 0), Math.min(Math.max(size, 1), 20));
    }

    @GetMapping("/products/{slug}/reviews/summary")
    public ReviewSummary reviewSummary(@PathVariable String slug) {
        return reviews.resume(slug);
    }

    @Operation(summary = "Suggestions de la recherche instantanée")
    @GetMapping("/search/suggest")
    public Suggestions suggest(@RequestParam(defaultValue = "") String q) {
        return catalog.suggestions(q.length() > 80 ? q.substring(0, 80) : q);
    }

    @GetMapping("/delivery-zones")
    public List<ZoneDto> zones() {
        return catalog.zones();
    }

    @GetMapping("/settings")
    public PublicSettings publicSettings() {
        return settings.publics();
    }

    static ProductSearch recherche(MultiValueMap<String, String> p) {
        Map<String, List<String>> attributs = new LinkedHashMap<>();
        p.forEach((cle, valeurs) -> {
            if (cle.startsWith(PREFIXE_ATTRIBUT) && cle.length() > PREFIXE_ATTRIBUT.length() && attributs.size() < 10) {
                List<String> v = valeurs.stream().filter(x -> x != null && !x.isBlank()).limit(20).toList();
                if (!v.isEmpty()) {
                    attributs.put(cle.substring(PREFIXE_ATTRIBUT.length()), v);
                }
            }
        });
        List<String> marques = p.getOrDefault("brand", List.of()).stream()
                .flatMap(b -> List.of(b.split(",")).stream()).map(String::strip).filter(b -> !b.isEmpty()).limit(30).toList();
        String q = p.getFirst("q");
        return new ProductSearch(q == null ? null : q.length() > 100 ? q.substring(0, 100) : q, p.getFirst("category"), marques,
                decimal(p.getFirst("minPrice")), decimal(p.getFirst("maxPrice")), "true".equals(p.getFirst("inStock")),
                "true".equals(p.getFirst("promo")), attributs, p.getFirst("sort"), entier(p.getFirst("page"), 0),
                entier(p.getFirst("size"), 24));
    }

    private static BigDecimal decimal(String v) {
        try {
            return v == null || v.isBlank() ? null : new BigDecimal(v.strip());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static int entier(String v, int defaut) {
        try {
            return v == null || v.isBlank() ? defaut : Integer.parseInt(v.strip());
        } catch (NumberFormatException e) {
            return defaut;
        }
    }
}
