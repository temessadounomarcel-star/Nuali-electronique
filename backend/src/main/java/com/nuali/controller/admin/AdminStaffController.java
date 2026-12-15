package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.service.StaffAdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — personnel, rôles et permissions")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('STAFF_MANAGE')")
public class AdminStaffController {
    private final StaffAdminService staff;

    @GetMapping("/staff")
    public List<StaffDto> list() {
        return staff.personnel();
    }

    @PostMapping("/staff")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffDto create(@Valid @RequestBody StaffCreateRequest r) {
        return staff.creer(r);
    }

    @PutMapping("/staff/{id}")
    public StaffDto update(@PathVariable Long id, @Valid @RequestBody StaffUpdateRequest r) {
        return staff.modifier(id, r);
    }

    @DeleteMapping("/staff/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        staff.supprimer(id);
    }

    @GetMapping("/roles")
    public List<RoleDto> roles() {
        return staff.roles();
    }

    @GetMapping("/permissions")
    public List<PermissionDto> permissions() {
        return staff.permissions();
    }

    @PostMapping("/roles")
    @ResponseStatus(HttpStatus.CREATED)
    public RoleDto createRole(@Valid @RequestBody RoleRequest r) {
        return staff.creerRole(r);
    }

    @PutMapping("/roles/{id}")
    public RoleDto updateRole(@PathVariable Long id, @Valid @RequestBody RoleRequest r) {
        return staff.modifierRole(id, r);
    }

    @DeleteMapping("/roles/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRole(@PathVariable Long id) {
        staff.supprimerRole(id);
    }
}
