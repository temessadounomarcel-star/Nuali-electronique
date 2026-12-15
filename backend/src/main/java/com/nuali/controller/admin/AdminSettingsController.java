package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.service.SettingsService;
import com.nuali.service.ZoneAdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — livraison et paramètres")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('SETTINGS_MANAGE')")
public class AdminSettingsController {
    private final ZoneAdminService zones;
    private final SettingsService settings;

    @GetMapping("/delivery-zones")
    public List<ZoneAdmin> zones() {
        return zones.liste();
    }

    @PostMapping("/delivery-zones")
    @ResponseStatus(HttpStatus.CREATED)
    public ZoneAdmin create(@Valid @RequestBody ZoneRequest r) {
        return zones.creer(r);
    }

    @PutMapping("/delivery-zones/{id}")
    public ZoneAdmin update(@PathVariable Long id, @Valid @RequestBody ZoneRequest r) {
        return zones.modifier(id, r);
    }

    @DeleteMapping("/delivery-zones/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        zones.supprimer(id);
    }

    @GetMapping("/settings")
    public Map<String, String> settings() {
        return settings.tous();
    }

    @PutMapping("/settings")
    public Map<String, String> update(@Valid @RequestBody SettingsRequest r) {
        return settings.modifier(r.values());
    }
}
