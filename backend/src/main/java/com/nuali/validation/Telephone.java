package com.nuali.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.constraints.Pattern;
import java.lang.annotation.*;

/** Numéro au format international : indicatif + chiffres (ex. +212612345678). */
@Documented
@Constraint(validatedBy = {})
@jakarta.validation.ReportAsSingleViolation
@Pattern(regexp = "^\\+?[0-9]{8,15}$")
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface Telephone {
    String message() default "Numéro de téléphone invalide (format international, ex. +212612345678).";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
