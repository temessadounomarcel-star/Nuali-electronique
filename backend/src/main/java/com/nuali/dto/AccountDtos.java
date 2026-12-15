package com.nuali.dto;

import com.nuali.validation.Telephone;
import jakarta.validation.constraints.*;
import java.time.Instant;

public final class AccountDtos {
    private AccountDtos() {}

    public record AddressDto(Long id, String label, String recipientName, String phone, String line1, String line2,
                             String city, Long zoneId, String zoneName, boolean isDefault) {}

    public record AddressRequest(
            @NotBlank(message = "Donnez un nom à cette adresse.") @Size(max = 60) String label,
            @NotBlank(message = "Le destinataire est obligatoire.") @Size(max = 160) String recipientName,
            @NotBlank(message = "Le téléphone est obligatoire.") @Telephone String phone,
            @NotBlank(message = "L'adresse est obligatoire.") @Size(max = 255) String line1,
            @Size(max = 255) String line2,
            @NotBlank(message = "La ville est obligatoire.") @Size(max = 100) String city,
            Long zoneId,
            boolean isDefault) {}

    public record ReviewRequest(@NotNull Long productId,
                                @Min(value = 1, message = "Note entre 1 et 5.") @Max(value = 5, message = "Note entre 1 et 5.") int rating,
                                @Size(max = 120) String title,
                                @Size(max = 2000) String comment) {}

    public record MyReview(Long id, Long productId, int rating, String title, String comment, String status, Instant createdAt) {}
}
