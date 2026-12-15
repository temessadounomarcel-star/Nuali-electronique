package com.nuali.exception;

import org.springframework.http.HttpStatus;

/** Règle métier non respectée (422). */
public class BusinessException extends ApiException {
    public BusinessException(String code, String message) {
        super(HttpStatus.UNPROCESSABLE_ENTITY, code, message);
    }
}
