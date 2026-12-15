package com.nuali;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nuali.entity.User;
import com.nuali.repository.CategoryRepository;
import com.nuali.repository.InventoryRepository;
import com.nuali.repository.RoleRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.RefreshCookies;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Parcours complets sur la vraie pile : MySQL, Redis, sécurité, transactions et verrous de stock. */
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ApiIntegrationTest extends IntegrationTestBase {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired RoleRepository roles;
    @Autowired CategoryRepository categories;
    @Autowired InventoryRepository inventory;

    static String admin;
    static Long produitId;
    static String produitSlug;
    static Long varianteId;
    static Long zoneId;

    private JsonNode lire(MvcResult r) throws Exception {
        return json.readTree(r.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private MvcResult login(String email, String motDePasse, String espace) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"%s\",\"space\":\"%s\"}".formatted(email, motDePasse, espace)))
                .andReturn();
    }

    private String jeton(String email, String motDePasse, String espace) throws Exception {
        MvcResult r = login(email, motDePasse, espace);
        assertThat(r.getResponse().getStatus()).as(r.getResponse().getContentAsString()).isEqualTo(200);
        return lire(r).get("accessToken").asText();
    }

    private ResultActions json(MockHttpServletRequestBuilder req, String jeton, String corps) throws Exception {
        if (jeton != null) {
            req.header("Authorization", "Bearer " + jeton);
        }
        return mvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private int stock() {
        return inventory.findAll().stream().filter(i -> i.getVariant().getId().equals(varianteId)).findFirst().orElseThrow().getQuantity();
    }

    private String commande(int quantite, String coupon) {
        return """
                {"items":[{"variantId":%d,"quantity":%d}],"firstName":"Invité","lastName":"Test",
                 "email":"invite@nuali.test","phone":"0612345678","addressLine1":"1 rue du test","city":"Casablanca",
                 "zoneId":%d,"couponCode":%s}""".formatted(varianteId, quantite, zoneId, coupon == null ? "null" : "\"" + coupon + "\"");
    }

    @BeforeEach
    void preparer() throws Exception {
        if (admin != null) {
            return;
        }
        admin = jeton(ADMIN_EMAIL, ADMIN_PASSWORD, "STAFF");
        Long categorie = categories.findBySlug("pc-portables").orElseThrow().getId();

        // Marque créée via l'API multipart (partie JSON "data", logo facultatif).
        MvcResult marque = mvc.perform(multipart("/api/admin/brands")
                        .file(new MockMultipartFile("data", "", "application/json",
                                "{\"name\":\"Marque Test\",\"active\":true,\"featured\":true}".getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isCreated()).andReturn();
        long marqueId = lire(marque).get("id").asLong();

        MvcResult p = json(post("/api/admin/products"), admin, """
                {"reference":"NE-TEST-1","name":"Portable Test 14","shortDescription":"Un portable de test",
                 "brandId":%d,"categoryId":%d,"price":5000.00,"warrantyMonths":12,"lowStockThreshold":1,
                 "featured":true,"active":true,
                 "variants":[{"name":"16 Go / 512 Go","sku":"PT14-16-512","active":true,"initialStock":3}],
                 "attributes":[]}""".formatted(marqueId, categorie))
                .andExpect(status().isCreated()).andReturn();
        JsonNode produit = lire(p);
        produitId = produit.get("id").asLong();
        produitSlug = produit.get("slug").asText();
        varianteId = produit.get("variants").get(0).get("id").asLong();
        assertThat(produit.get("variants").get(0).get("stock").asInt()).isEqualTo(3);

        JsonNode zones = lire(mvc.perform(get("/api/catalog/delivery-zones")).andExpect(status().isOk()).andReturn());
        // Zone payante (la première est le retrait en boutique, gratuit).
        for (JsonNode z : zones) {
            if (z.get("fee").decimalValue().signum() > 0) {
                zoneId = z.get("id").asLong();
                break;
            }
        }
        assertThat(zoneId).isNotNull();
    }

    @Test
    @Order(1)
    void routesPubliquesEtProtegees() throws Exception {
        mvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer faux.jeton.x")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/catalog/categories")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5));
        mvc.perform(get("/api/catalog/products/" + produitSlug)).andExpect(status().isOk())
                .andExpect(jsonPath("$.reference").value("NE-TEST-1"));
        mvc.perform(get("/api/catalog/products").param("q", "Portable Test")).andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].slug").value(produitSlug));
        mvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + admin)).andExpect(status().isOk());
    }

    @Test
    @Order(2)
    void inscriptionValidationConnexionEtRenouvellement() throws Exception {
        json(post("/api/auth/register"), null, """
                {"firstName":"Awa","lastName":"Client","email":"client@nuali.test","phone":"0600000001","password":"MotDePasse1"}""")
                .andExpect(status().isCreated()).andExpect(jsonPath("$.accessToken").doesNotExist());
        json(post("/api/auth/register"), null, """
                {"firstName":"Awa","lastName":"Client","email":"client@nuali.test","password":"MotDePasse1"}""")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("EMAIL_UTILISE"));
        json(post("/api/auth/register"), null, """
                {"firstName":"A","lastName":"B","email":"faible@nuali.test","password":"court"}""")
                .andExpect(status().isBadRequest());

        // Connexion refusée tant que l'e-mail n'est pas validé.
        MvcResult refus = login("client@nuali.test", "MotDePasse1", "CUSTOMER");
        assertThat(refus.getResponse().getStatus()).isEqualTo(403);
        assertThat(lire(refus).get("code").asText()).isEqualTo("EMAIL_NON_VERIFIE");
        json(post("/api/auth/email/verify"), null, "{\"token\":\"faux\"}")
                .andExpect(status().isUnprocessableEntity()).andExpect(jsonPath("$.code").value("LIEN_INVALIDE"));
        User u = users.findByEmailIgnoreCase("client@nuali.test").orElseThrow();
        u.setEmailVerified(true);
        users.save(u);

        MvcResult ok = login("client@nuali.test", "MotDePasse1", "CUSTOMER");
        assertThat(ok.getResponse().getStatus()).isEqualTo(200);
        String cookie = ok.getResponse().getHeader("Set-Cookie");
        assertThat(cookie).contains(RefreshCookies.NOM + "=").contains("HttpOnly").contains("SameSite=Strict").contains("Path=/api/auth");
        String client = lire(ok).get("accessToken").asText();
        assertThat(lire(ok).get("user").get("staff").asBoolean()).isFalse();

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + client)).andExpect(status().isOk());
        mvc.perform(get("/api/me/orders").header("Authorization", "Bearer " + client)).andExpect(status().isOk());
        // Un client n'accède jamais à l'administration, ni à l'espace personnel.
        mvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + client)).andExpect(status().isForbidden());
        assertThat(login("client@nuali.test", "MotDePasse1", "STAFF").getResponse().getStatus()).isEqualTo(401);
        assertThat(login(ADMIN_EMAIL, ADMIN_PASSWORD, "CUSTOMER").getResponse().getStatus()).isEqualTo(401);
        assertThat(login("client@nuali.test", "mauvais", "CUSTOMER").getResponse().getStatus()).isEqualTo(401);

        // Renouvellement : en-tête obligatoire, cookie à usage unique (rotation).
        String valeur = cookie.substring(cookie.indexOf('=') + 1, cookie.indexOf(';'));
        mvc.perform(post("/api/auth/refresh").cookie(new Cookie(RefreshCookies.NOM, valeur))).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/refresh").cookie(new Cookie(RefreshCookies.NOM, valeur)).header(RefreshCookies.ENTETE_CLIENT, "web"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.accessToken").isNotEmpty());
        mvc.perform(post("/api/auth/refresh").cookie(new Cookie(RefreshCookies.NOM, valeur)).header(RefreshCookies.ENTETE_CLIENT, "web"))
                .andExpect(status().isUnauthorized());

        // Favoris et adresses.
        mvc.perform(put("/api/me/favorites/" + produitId).header("Authorization", "Bearer " + client)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/me/favorites/ids").header("Authorization", "Bearer " + client))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0]").value(produitId));
    }

    @Test
    @Order(3)
    void commandeDecrementeLeStockEtRefuseLaSurvente() throws Exception {
        json(post("/api/cart/quote"), null, "{\"items\":[{\"variantId\":%d,\"quantity\":2}],\"zoneId\":%d}".formatted(varianteId, zoneId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.subtotal").value(10000.0))
                .andExpect(jsonPath("$.freeShipping").value(true));

        MvcResult r = json(post("/api/checkout"), null, commande(2, null)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.payment.method").value("CASH_ON_DELIVERY")).andReturn();
        JsonNode commande = lire(r);
        assertThat(stock()).isEqualTo(1);

        // Plus que 1 en stock : 2 sont refusés, rien n'est décrémenté.
        json(post("/api/checkout"), null, commande(2, null)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STOCK_INSUFFISANT"));
        assertThat(stock()).isEqualTo(1);

        // Suivi public par code non devinable.
        mvc.perform(get("/api/orders/track/" + commande.get("trackingCode").asText())).andExpect(status().isOk())
                .andExpect(jsonPath("$.orderNumber").value(commande.get("orderNumber").asText()));
        mvc.perform(get("/api/orders/track/NE-AAAAA-BBBBB-CCCCC")).andExpect(status().isNotFound());

        long id = commande.get("id").asLong();
        // Transition interdite.
        json(post("/api/admin/orders/" + id + "/status"), admin, "{\"status\":\"DELIVERED\"}").andExpect(status().isUnprocessableEntity());
        json(post("/api/admin/orders/" + id + "/status"), admin, "{\"status\":\"CONFIRMED\"}").andExpect(status().isOk());
        // Annulation : le stock est restitué.
        json(post("/api/admin/orders/" + id + "/status"), admin, "{\"status\":\"CANCELLED\",\"note\":\"Test\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        assertThat(stock()).isEqualTo(3);

        // Historique des mouvements : entrée initiale, vente, retour.
        mvc.perform(get("/api/admin/stock/movements").param("variantId", varianteId.toString()).header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    @Order(4)
    void codePromoEtLivraison() throws Exception {
        json(post("/api/admin/coupons"), admin, """
                {"code":"TEST10","type":"PERCENT","value":10,"minOrderAmount":1000,"maxDiscount":300,"usageLimit":1,"active":true}""")
                .andExpect(status().isCreated());
        json(post("/api/cart/quote"), null, "{\"items\":[{\"variantId\":%d,\"quantity\":1}],\"zoneId\":%d,\"couponCode\":\"test10\"}"
                        .formatted(varianteId, zoneId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.discount").value(300.0))
                .andExpect(jsonPath("$.coupon.valid").value(true));
        json(post("/api/checkout"), null, commande(1, "TEST10")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.discountAmount").value(300.0));
        // Limite d'utilisation atteinte.
        json(post("/api/checkout"), null, commande(1, "TEST10")).andExpect(status().is4xxClientError());
        assertThat(stock()).isEqualTo(2);
    }

    @Test
    @Order(5)
    void rolesEtPermissions() throws Exception {
        long roleStock = roles.findByCode("STOCK_MANAGER").orElseThrow().getId();
        json(post("/api/admin/staff"), admin, """
                {"firstName":"Gest","lastName":"Stock","email":"stock@nuali.test","roleId":%d,"password":"StockTest123"}"""
                .formatted(roleStock)).andExpect(status().isCreated());
        String stock = jeton("stock@nuali.test", "StockTest123", "STAFF");

        mvc.perform(get("/api/admin/stock").header("Authorization", "Bearer " + stock)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + stock)).andExpect(status().isOk());
        mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + stock)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/staff").header("Authorization", "Bearer " + stock)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/products/" + produitId).header("Authorization", "Bearer " + stock)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/products/" + produitId).header("Authorization", "Bearer " + stock)).andExpect(status().isForbidden());

        // Entrée de stock manuelle ; les types réservés aux commandes sont refusés.
        json(post("/api/admin/stock/movements"), stock, "{\"variantId\":%d,\"type\":\"IN\",\"quantity\":5,\"reason\":\"Arrivage\"}"
                .formatted(varianteId)).andExpect(status().isCreated());
        json(post("/api/admin/stock/movements"), stock, "{\"variantId\":%d,\"type\":\"SALE\",\"quantity\":1}"
                .formatted(varianteId)).andExpect(status().isUnprocessableEntity());
        assertThat(stock()).isEqualTo(7);

        // Le super administrateur ne peut pas être supprimé par lui-même.
        long moi = users.findByEmailIgnoreCase(ADMIN_EMAIL).orElseThrow().getId();
        mvc.perform(delete("/api/admin/staff/" + moi).header("Authorization", "Bearer " + admin)).andExpect(status().is4xxClientError());
    }

    @Test
    @Order(6)
    void catalogueAdministrable() throws Exception {
        Long parent = categories.findBySlug("informatique").orElseThrow().getId();
        MvcResult c = mvc.perform(multipart("/api/admin/categories")
                        .file(new MockMultipartFile("data", "", "application/json",
                                ("{\"parentId\":" + parent + ",\"name\":\"Mini PC\",\"active\":true,\"position\":9}").getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.slug").value("mini-pc")).andReturn();
        long id = lire(c).get("id").asLong();
        // Un fichier qui n'est pas une image est refusé (signature binaire contrôlée).
        mvc.perform(multipart("/api/admin/categories")
                        .file(new MockMultipartFile("data", "", "application/json",
                                "{\"name\":\"Piège\",\"active\":true}".getBytes(StandardCharsets.UTF_8)))
                        .file(new MockMultipartFile("image", "x.png", "image/png", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)))
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().is4xxClientError());
        mvc.perform(get("/api/catalog/categories/mini-pc")).andExpect(status().isOk());
        mvc.perform(delete("/api/admin/categories/" + id).header("Authorization", "Bearer " + admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/catalog/categories/mini-pc")).andExpect(status().isNotFound());

        // Désactivation : le produit disparaît de la vitrine.
        mvc.perform(patch("/api/admin/products/" + produitId + "/active").header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"active\":false}")).andExpect(status().isOk());
        mvc.perform(get("/api/catalog/products/" + produitSlug)).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/audit").header("Authorization", "Bearer " + admin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").isNumber());
    }

    /**
     * Régression : une promotion couvrant un produit vedette et un produit non vedette. L'accueil charge d'abord
     * les vedettes ; la section promotions doit malgré tout appliquer la remise aux deux produits.
     */
    @Test
    @Order(7)
    void promotionAppliqueeATousLesProduitsDeLAccueil() throws Exception {
        Long categorie = categories.findBySlug("pc-portables").orElseThrow().getId();
        long[] ids = new long[2];
        for (int i = 0; i < 2; i++) {
            MvcResult r = json(post("/api/admin/products"), admin, """
                    {"reference":"NE-PROMO-%d","name":"Produit promo %d","price":1000.00,"categoryId":%d,"warrantyMonths":12,
                     "lowStockThreshold":1,"featured":%b,"active":true,
                     "variants":[{"name":"Standard","sku":"PROMO-%d","active":true,"initialStock":5}],"attributes":[]}"""
                    .formatted(i, i, categorie, i == 0, i)).andExpect(status().isCreated()).andReturn();
            ids[i] = lire(r).get("id").asLong();
        }
        json(post("/api/admin/promotions"), admin, """
                {"name":"Promo test","type":"PERCENT","value":20,"startsAt":"2020-01-01T00:00:00Z","endsAt":"2099-01-01T00:00:00Z",
                 "active":true,"productIds":[%d,%d]}""".formatted(ids[0], ids[1])).andExpect(status().isCreated());

        JsonNode accueil = lire(mvc.perform(get("/api/catalog/home")).andExpect(status().isOk()).andReturn());
        assertThat(accueil.get("featured")).hasSize(1);
        assertThat(accueil.get("promotions")).hasSize(2);
        for (JsonNode carte : accueil.get("promotions")) {
            assertThat(carte.get("finalPrice").decimalValue()).as(carte.get("name").asText()).isEqualByComparingTo("800");
        }
    }
}
