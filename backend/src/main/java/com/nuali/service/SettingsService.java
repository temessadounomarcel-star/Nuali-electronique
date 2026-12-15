package com.nuali.service;

import com.nuali.config.CacheNames;
import com.nuali.config.CatalogCacheEvictor;
import com.nuali.dto.CatalogDtos.PublicSettings;
import com.nuali.entity.Setting;
import com.nuali.exception.BusinessException;
import com.nuali.repository.SettingRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Paramètres de la boutique (table settings), modifiables dans l'administration. */
@Service
@RequiredArgsConstructor
public class SettingsService {
    public static final String STORE_NAME = "store_name";
    public static final String CURRENCY = "currency";
    public static final String FREE_SHIPPING = "free_shipping_threshold";
    public static final String MAX_QTY = "max_quantity_per_item";
    public static final Set<String> CLES = Set.of(STORE_NAME, CURRENCY, FREE_SHIPPING, MAX_QTY, "contact_email",
            "contact_phone", "contact_address", "opening_hours", "announcement");

    private final SettingRepository repository;
    private final CatalogCacheEvictor evictor;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public Map<String, String> tous() {
        Map<String, String> m = new LinkedHashMap<>();
        CLES.stream().sorted().forEach(k -> m.put(k, ""));
        repository.findAll().forEach(s -> m.put(s.getKey(), s.getValue() == null ? "" : s.getValue()));
        return m;
    }

    public String valeur(String cle, String defaut) {
        return repository.findById(cle).map(Setting::getValue).filter(v -> !v.isBlank()).orElse(defaut);
    }

    public String devise() {
        return valeur(CURRENCY, "DH");
    }

    /** Seuil de livraison offerte ; 0 ou vide : jamais offerte. */
    public BigDecimal seuilLivraisonOfferte() {
        try {
            return new BigDecimal(valeur(FREE_SHIPPING, "0").replace(',', '.').strip());
        } catch (NumberFormatException e) {
            return BigDecimal.ZERO;
        }
    }

    public int quantiteMaxParArticle() {
        try {
            return Math.max(1, Integer.parseInt(valeur(MAX_QTY, "10").strip()));
        } catch (NumberFormatException e) {
            return 10;
        }
    }

    @Cacheable(CacheNames.SETTINGS)
    @Transactional(readOnly = true)
    public PublicSettings publics() {
        Map<String, String> m = tous();
        return new PublicSettings(m.get(STORE_NAME), devise(), seuilLivraisonOfferte(), quantiteMaxParArticle(),
                m.get("contact_email"), m.get("contact_phone"), m.get("contact_address"), m.get("opening_hours"),
                m.get("announcement"));
    }

    @Transactional
    public Map<String, String> modifier(Map<String, String> valeurs) {
        for (var e : valeurs.entrySet()) {
            if (!CLES.contains(e.getKey())) {
                throw new BusinessException("PARAMETRE_INCONNU", "Paramètre inconnu : " + e.getKey());
            }
            String v = e.getValue() == null ? "" : e.getValue().strip();
            if ((e.getKey().equals(FREE_SHIPPING) || e.getKey().equals(MAX_QTY)) && !v.isEmpty() && !v.matches("^\\d+([.,]\\d{1,2})?$")) {
                throw new BusinessException("PARAMETRE_INVALIDE", "Valeur numérique attendue pour " + e.getKey() + ".");
            }
            Setting s = repository.findById(e.getKey()).orElseGet(() -> new Setting(e.getKey(), v));
            s.setValue(v);
            repository.save(s);
        }
        audit.journaliser("PARAMETRES_MODIFIES", "settings", null, String.join(", ", valeurs.keySet()));
        evictor.catalogue();
        return tous();
    }
}
