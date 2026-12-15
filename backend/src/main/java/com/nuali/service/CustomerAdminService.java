package com.nuali.service;

import com.nuali.dto.AdminDtos.CustomerDetail;
import com.nuali.dto.AdminDtos.CustomerRow;
import com.nuali.dto.PageResponse;
import com.nuali.entity.User;
import com.nuali.exception.NotFoundException;
import com.nuali.mapper.OrderMapper;
import com.nuali.repository.AddressRepository;
import com.nuali.repository.OrderRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.RefreshTokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class CustomerAdminService {
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final AddressRepository addressRepository;
    private final RefreshTokenService refreshTokens;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public PageResponse<CustomerRow> chercher(String q, int page, int size) {
        String motif = q == null || q.isBlank() ? null : "%" + q.strip().toLowerCase() + "%";
        return PageResponse.of(userRepository.chercherClients(motif, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                this::ligne);
    }

    @Transactional(readOnly = true)
    public CustomerDetail detail(Long id) {
        User u = client(id);
        return new CustomerDetail(ligne(u),
                addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(id).stream().map(AccountService::dto).toList(),
                orderRepository.findByUserIdOrderByCreatedAtDesc(id, PageRequest.of(0, 50)).map(OrderMapper::resume).getContent());
    }

    public CustomerRow activer(Long id, boolean actif) {
        User u = client(id);
        u.setActive(actif);
        if (!actif) {
            refreshTokens.revoquerTout(id);
        }
        audit.journaliser(actif ? "CLIENT_ACTIVE" : "CLIENT_DESACTIVE", "user", id, u.getEmail());
        return ligne(u);
    }

    private User client(Long id) {
        return userRepository.findById(id).filter(u -> !u.isStaff()).orElseThrow(() -> new NotFoundException("Client introuvable."));
    }

    private CustomerRow ligne(User u) {
        return new CustomerRow(u.getId(), u.getFirstName(), u.getLastName(), u.getEmail(), u.getPhone(), u.isActive(),
                u.isEmailVerified(), u.getCreatedAt(), u.getLastLoginAt(), orderRepository.countByUserId(u.getId()),
                orderRepository.totalDepense(u.getId()));
    }
}
