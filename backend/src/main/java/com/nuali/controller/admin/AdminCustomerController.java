package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.service.CustomerAdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — clients")
@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
public class AdminCustomerController {
    private final CustomerAdminService customers;

    @PreAuthorize("hasAnyAuthority('CUSTOMER_VIEW','CUSTOMER_MANAGE')")
    @GetMapping
    public PageResponse<CustomerRow> list(@RequestParam(required = false) String q, @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "20") int size) {
        return customers.chercher(q, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    @PreAuthorize("hasAnyAuthority('CUSTOMER_VIEW','CUSTOMER_MANAGE')")
    @GetMapping("/{id}")
    public CustomerDetail detail(@PathVariable Long id) {
        return customers.detail(id);
    }

    @PreAuthorize("hasAuthority('CUSTOMER_MANAGE')")
    @PatchMapping("/{id}/active")
    public CustomerRow active(@PathVariable Long id, @RequestBody ActiveRequest r) {
        return customers.activer(id, r.active());
    }
}
