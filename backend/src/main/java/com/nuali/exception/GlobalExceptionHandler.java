package com.nuali.exception;

import jakarta.validation.ConstraintViolationException;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestCookieException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** Toutes les erreurs sont renvoyées au format RFC 7807 avec un "code" stable exploitable par le frontend. */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(StockInsuffisantException.class)
    ProblemDetail stock(StockInsuffisantException ex) {
        ProblemDetail pd = build(ex.getStatus(), ex.getCode(), ex.getMessage());
        pd.setProperty("problemes", ex.getProblemes());
        return pd;
    }

    @ExceptionHandler(ApiException.class)
    ProblemDetail api(ApiException ex) {
        return build(ex.getStatus(), ex.getCode(), ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail validation(MethodArgumentNotValidException ex) {
        Map<String, String> erreurs = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(fe -> erreurs.putIfAbsent(fe.getField(), fe.getDefaultMessage()));
        ex.getBindingResult().getGlobalErrors().forEach(ge -> erreurs.putIfAbsent(ge.getObjectName(), ge.getDefaultMessage()));
        ProblemDetail pd = build(HttpStatus.BAD_REQUEST, "VALIDATION", "Certains champs sont invalides.");
        pd.setProperty("erreurs", erreurs);
        return pd;
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ProblemDetail violation(ConstraintViolationException ex) {
        Map<String, String> erreurs = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(v -> erreurs.putIfAbsent(v.getPropertyPath().toString(), v.getMessage()));
        ProblemDetail pd = build(HttpStatus.BAD_REQUEST, "VALIDATION", "Certains paramètres sont invalides.");
        pd.setProperty("erreurs", erreurs);
        return pd;
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    ProblemDetail illisible(Exception ex) {
        return build(HttpStatus.BAD_REQUEST, "REQUETE_INVALIDE", "La requête est mal formée.");
    }

    @ExceptionHandler(MissingRequestCookieException.class)
    ProblemDetail cookie(MissingRequestCookieException ex) {
        return build(HttpStatus.UNAUTHORIZED, "SESSION_EXPIREE", "Votre session a expiré, veuillez vous reconnecter.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ProblemDetail upload(MaxUploadSizeExceededException ex) {
        return build(HttpStatus.PAYLOAD_TOO_LARGE, "FICHIER_TROP_VOLUMINEUX", "Le fichier dépasse la taille autorisée (5 Mo).");
    }

    @ExceptionHandler({AccessDeniedException.class, AuthorizationDeniedException.class})
    ProblemDetail interdit(Exception ex) {
        return build(HttpStatus.FORBIDDEN, "ACCES_REFUSE", "Vous n'avez pas les droits nécessaires.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail integrite(DataIntegrityViolationException ex) {
        log.warn("Violation d'intégrité : {}", ex.getMostSpecificCause().getMessage());
        return build(HttpStatus.CONFLICT, "CONFLIT", "Cette opération entre en conflit avec des données existantes.");
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ProblemDetail methode(HttpRequestMethodNotSupportedException ex) {
        return build(HttpStatus.METHOD_NOT_ALLOWED, "METHODE_NON_AUTORISEE", "Méthode HTTP non autorisée.");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ProblemDetail introuvable(NoResourceFoundException ex) {
        return build(HttpStatus.NOT_FOUND, "INTROUVABLE", "Ressource introuvable.");
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail inattendue(Exception ex) {
        log.error("Erreur inattendue", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "ERREUR_INTERNE", "Une erreur inattendue est survenue.");
    }

    public static ProblemDetail build(HttpStatus status, String code, String message) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, message);
        pd.setTitle(status.getReasonPhrase());
        pd.setProperty("code", code);
        return pd;
    }
}
