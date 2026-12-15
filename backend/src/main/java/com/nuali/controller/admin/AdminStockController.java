package com.nuali.controller.admin;

import com.nuali.dto.AdminDtos.*;
import com.nuali.dto.PageResponse;
import com.nuali.enums.StockMovementType;
import com.nuali.service.StockService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Administration — stocks")
@RestController
@RequestMapping("/api/admin/stock")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('STOCK_MANAGE')")
public class AdminStockController {
    private final StockService stock;

    @GetMapping
    public PageResponse<StockRow> list(@RequestParam(required = false) String q, @RequestParam(defaultValue = "ALL") String status,
                                       @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "25") int size) {
        return stock.etat(q, status, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }

    @GetMapping("/summary")
    public StockSummary summary() {
        return stock.resume();
    }

    @PostMapping("/movements")
    @ResponseStatus(HttpStatus.CREATED)
    public MovementDto move(@Valid @RequestBody StockMovementRequest r) {
        return stock.mouvementManuel(r);
    }

    @GetMapping("/movements")
    public PageResponse<MovementDto> movements(@RequestParam(required = false) Long variantId,
                                               @RequestParam(required = false) StockMovementType type,
                                               @RequestParam(required = false) String q,
                                               @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "25") int size) {
        return stock.historique(variantId, type, q, Math.max(page, 0), Math.min(Math.max(size, 1), 100));
    }
}
