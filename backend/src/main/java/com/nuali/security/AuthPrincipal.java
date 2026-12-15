package com.nuali.security;

/** Identité extraite du jeton d'accès : identifiant, e-mail, code du rôle et appartenance au personnel. */
public record AuthPrincipal(Long id, String email, String role, boolean staff) {}
