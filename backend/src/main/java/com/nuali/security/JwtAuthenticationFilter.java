package com.nuali.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nuali.exception.GlobalExceptionHandler;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authentifie la requête à partir de l'en-tête « Authorization: Bearer ». Autorités accordées :
 * ROLE_&lt;code du rôle&gt;, STAFF pour le personnel, et chaque permission du rôle (relue en base, voir PermissionService).
 * Un jeton présent mais invalide ou expiré provoque une 401 « TOKEN_EXPIRE » pour que le frontend le renouvelle.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final PermissionService permissionService;
    private final ObjectMapper objectMapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        String uri = request.getRequestURI();
        boolean routeAuthPublique = uri.startsWith("/api/auth/") && !uri.equals("/api/auth/me")
                && !uri.equals("/api/auth/password") && !uri.equals("/api/auth/profile") && !uri.equals("/api/auth/avatar");
        if (header == null || !header.startsWith("Bearer ") || routeAuthPublique) {
            chain.doFilter(request, response);
            return;
        }
        try {
            AuthPrincipal principal = jwtService.valider(header.substring(7).trim());
            List<GrantedAuthority> autorites = new ArrayList<>();
            autorites.add(new SimpleGrantedAuthority("ROLE_" + principal.role()));
            if (principal.staff()) {
                autorites.add(new SimpleGrantedAuthority("STAFF"));
                permissionService.permissions(principal.role()).forEach(p -> autorites.add(new SimpleGrantedAuthority(p)));
            } else {
                autorites.add(new SimpleGrantedAuthority("CUSTOMER"));
            }
            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(principal, null, autorites));
            chain.doFilter(request, response);
        } catch (JwtException | IllegalArgumentException e) {
            SecurityContextHolder.clearContext();
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            objectMapper.writeValue(response.getOutputStream(), GlobalExceptionHandler.build(HttpStatus.UNAUTHORIZED,
                    "TOKEN_EXPIRE", "Votre session a expiré."));
        }
    }
}
