package com.nuali.config;

import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.type.TypeFactory;
import com.nuali.dto.CatalogDtos.*;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.autoconfigure.cache.RedisCacheManagerBuilderCustomizer;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.serializer.Jackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;

/**
 * Cache Redis des données publiques uniquement (aucune donnée personnelle). Sérialiseurs JSON typés par cache :
 * pas de typage polymorphe, donc pas de désérialisation arbitraire. L'accueil (prix promotionnels) expire vite.
 */
@Configuration
@ConditionalOnProperty(name = "spring.cache.type", havingValue = "redis")
public class RedisCacheConfig {

    @Bean
    RedisCacheManagerBuilderCustomizer nualiCaches(ObjectMapper objectMapper) {
        ObjectMapper mapper = objectMapper.copy();
        TypeFactory tf = mapper.getTypeFactory();
        return builder -> builder
                .cacheDefaults(config(mapper, tf.constructType(Object.class), Duration.ofMinutes(5)))
                .withCacheConfiguration(CacheNames.CATEGORIES, config(mapper, list(tf, CategoryNode.class), Duration.ofHours(1)))
                .withCacheConfiguration(CacheNames.BRANDS, config(mapper, list(tf, BrandDto.class), Duration.ofHours(1)))
                .withCacheConfiguration(CacheNames.ZONES, config(mapper, list(tf, ZoneDto.class), Duration.ofHours(1)))
                .withCacheConfiguration(CacheNames.SETTINGS, config(mapper, tf.constructType(PublicSettings.class), Duration.ofHours(1)))
                .withCacheConfiguration(CacheNames.HOME, config(mapper, tf.constructType(HomeData.class), Duration.ofMinutes(2)));
    }

    private static JavaType list(TypeFactory tf, Class<?> element) {
        return tf.constructCollectionType(List.class, element);
    }

    private static RedisCacheConfiguration config(ObjectMapper mapper, JavaType type, Duration ttl) {
        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(ttl)
                .disableCachingNullValues()
                .prefixCacheNameWith("nuali:")
                .serializeValuesWith(SerializationPair.fromSerializer(new Jackson2JsonRedisSerializer<>(mapper, type)));
    }
}
