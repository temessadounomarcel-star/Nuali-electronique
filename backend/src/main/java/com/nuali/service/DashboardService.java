package com.nuali.service;

import com.nuali.dto.AdminDtos.*;
import com.nuali.enums.OrderStatus;
import com.nuali.repository.*;
import com.nuali.security.Permissions;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Indicateurs du tableau de bord : chiffre d'affaires, commandes, clients, stock, ventes des 30 derniers jours. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final OrderService orderService;

    public Dashboard tableau() {
        LocalDate aujourdhui = LocalDate.now(ZoneOffset.UTC);
        LocalDate debut = aujourdhui.minusDays(29);
        Instant depuis = debut.atStartOfDay(ZoneOffset.UTC).toInstant();

        Map<LocalDate, long[]> nb = new TreeMap<>();
        Map<LocalDate, BigDecimal> montants = new TreeMap<>();
        for (LocalDate d = debut; !d.isAfter(aujourdhui); d = d.plusDays(1)) {
            nb.put(d, new long[1]);
            montants.put(d, BigDecimal.ZERO);
        }
        for (Object[] r : orderRepository.ventesDepuis(depuis)) {
            LocalDate jour = ((Instant) r[0]).atZone(ZoneOffset.UTC).toLocalDate();
            if (nb.containsKey(jour)) {
                nb.get(jour)[0]++;
                montants.merge(jour, (BigDecimal) r[1], BigDecimal::add);
            }
        }
        List<DailySale> ventes = nb.keySet().stream().map(d -> new DailySale(d, nb.get(d)[0], montants.get(d))).toList();

        Map<OrderStatus, Long> parStatut = new EnumMap<>(OrderStatus.class);
        for (OrderStatus s : OrderStatus.values()) {
            parStatut.put(s, 0L);
        }
        orderRepository.compterParStatut().forEach(r -> parStatut.put((OrderStatus) r[0], (Long) r[1]));
        long total = parStatut.values().stream().mapToLong(Long::longValue).sum();

        Kpis kpis = new Kpis(orderRepository.chiffreAffairesDepuis(depuis), orderRepository.chiffreAffairesEncaisse(),
                orderRepository.commandesDepuis(depuis), total, parStatut.get(OrderStatus.PENDING),
                userRepository.countByRoleCode(Permissions.ROLE_CUSTOMER), productRepository.count(),
                productRepository.countByActiveTrue(), inventoryRepository.compterRuptures(), inventoryRepository.compterStocksFaibles());

        List<TopProduct> top = orderItemRepository.plusVendus(PageRequest.of(0, 5)).stream()
                .map(r -> new TopProduct((Long) r[0], (String) r[1], ((Number) r[2]).longValue(), (BigDecimal) r[3])).toList();
        List<StatusCount> statuts = parStatut.entrySet().stream()
                .map(e -> new StatusCount(e.getKey(), e.getKey().libelle(), e.getValue())).toList();
        return new Dashboard(kpis, ventes, top, orderService.recentes(8), statuts);
    }
}
