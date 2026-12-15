package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.Dashboard;
import com.nuali.dto.AdminDtos.AuditDto;
import com.nuali.dto.PageResponse;
import com.nuali.service.AuditService;
import com.nuali.service.DashboardService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — tableau de bord et journal")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminDashboardController {
    private final DashboardService dashboard;
    private final AuditService audit;

    @PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return dashboard.tableau();
    }

    @PreAuthorize("hasAuthority('AUDIT_VIEW')")
    @GetMapping("/audit")
    public PageResponse<AuditDto> audit(@RequestParam(required = false) String q, @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "30") int size) {
        return audit.chercher(q, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }
}
