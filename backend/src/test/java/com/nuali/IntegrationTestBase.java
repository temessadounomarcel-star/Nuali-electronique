package com.nuali;

import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Base des tests d'intégration : MySQL 8.4 et Redis 7 réels (Testcontainers), schéma créé par Flyway
 * puis validé par Hibernate. Les conteneurs sont partagés par toutes les classes de test.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTestBase {
    public static final String ADMIN_EMAIL = "admin@nuali.test";
    public static final String ADMIN_PASSWORD = "AdminTest123";

    @ServiceConnection
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>(DockerImageName.parse("mysql:8.4"))
            .withDatabaseName("nuali").withUsername("nuali").withPassword("nuali-test");

    @ServiceConnection(name = "redis")
    static final GenericContainer<?> REDIS = new GenericContainer<>(DockerImageName.parse("redis:7-alpine")).withExposedPorts(6379);

    static {
        MYSQL.start();
        REDIS.start();
    }

    @DynamicPropertySource
    static void proprietes(DynamicPropertyRegistry r) {
        r.add("app.jwt.secret", () -> "secret-de-test-uniquement-pour-les-tests-0123456789");
        r.add("app.mail.enabled", () -> "false");
        r.add("app.uploads.dir", () -> System.getProperty("java.io.tmpdir") + "/nuali-test-uploads");
        r.add("app.bootstrap-admin.email", () -> ADMIN_EMAIL);
        r.add("app.bootstrap-admin.password", () -> ADMIN_PASSWORD);
        r.add("app.demo-data", () -> "false");
    }
}
