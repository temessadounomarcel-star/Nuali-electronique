package com.nuali.config;

import com.nuali.util.ApresCommit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;

/** Vide les caches publics après une écriture (une fois la transaction validée). */
@Slf4j
@Component
@RequiredArgsConstructor
public class CatalogCacheEvictor {
    private final CacheManager cacheManager;

    public void catalogue() {
        ApresCommit.executer(() -> {
            for (String nom : CacheNames.TOUS) {
                try {
                    Cache cache = cacheManager.getCache(nom);
                    if (cache != null) {
                        cache.clear();
                    }
                } catch (RuntimeException e) {
                    log.warn("Impossible de vider le cache {} : {}", nom, e.getMessage());
                }
            }
        });
    }
}
