package com.nuali.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import java.lang.annotation.*;

/** Au moins 8 caractères, dont une lettre et un chiffre. */
@Documented
@Constraint(validatedBy = MotDePasseFortValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface MotDePasseFort {
    String message() default "Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
