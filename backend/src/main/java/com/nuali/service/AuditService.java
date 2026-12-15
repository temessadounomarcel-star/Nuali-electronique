package com.nuali.service;

import com.nuali.dto.AdminDtos.AuditDto;
import com.nuali.dto.PageResponse;
import com.nuali.entity.AuditLog;
import com.nuali.repository.AuditLogRepository;
import com.nuali.repository.UserRepository;
import com.nuali.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Journal des opérations sensibles, enregistré dans la même transaction que l'opération elle-même. */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditService {
    private final AuditLogRepository repository;
    private final UserRepository userRepository;

    @Transactional
    public void journaliser(String action, String entite, Object id, String details) {
        AuditLog a = new AuditLog();
        a.setAction(action);
        a.setEntityType(entite);
        a.setEntityId(id == null ? null : String.valueOf(id));
        a.setDetails(details == null ? null : details.length() > 2000 ? details.substring(0, 2000) : details);
        CurrentUser.optional().ifPresent(p -> {
            a.setUser(userRepository.getReferenceById(p.id()));
            a.setUserEmail(p.email());
        });
        a.setIp(ip());
        repository.save(a);
        log.info("Audit {} {} {} par {}", action, entite, id, a.getUserEmail() == null ? "système" : a.getUserEmail());
    }

    /** Variante pour les actions dont l'auteur n'est pas encore authentifié (connexion, inscription). */
    @Transactional
    public void journaliserPour(Long userId, String email, String action, String details) {
        AuditLog a = new AuditLog();
        a.setAction(action);
        a.setEntityType("user");
        a.setEntityId(userId == null ? null : String.valueOf(userId));
        a.setDetails(details);
        if (userId != null) {
            a.setUser(userRepository.getReferenceById(userId));
        }
        a.setUserEmail(email);
        a.setIp(ip());
        repository.save(a);
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditDto> chercher(String q, int page, int size) {
        String motif = q == null || q.isBlank() ? null : "%" + q.strip().toLowerCase() + "%";
        return PageResponse.of(repository.chercher(motif, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"))),
                a -> new AuditDto(a.getId(), a.getCreatedAt(), a.getUserEmail(), a.getAction(), a.getEntityType(),
                        a.getEntityId(), a.getDetails(), a.getIp()));
    }

    private static String ip() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            HttpServletRequest r = attrs.getRequest();
            return r.getRemoteAddr();
        }
        return null;
    }
}
