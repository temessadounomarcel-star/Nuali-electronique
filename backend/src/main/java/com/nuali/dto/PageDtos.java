package com.nuali.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class PageDtos {
    private PageDtos() {}

    /** Contenu en texte simple : « ## Titre », « - élément de liste », ligne vide entre les paragraphes. */
    public record SitePageDto(String slug, String title, String content, Instant updatedAt) {}

    public record SitePageRequest(@NotBlank(message = "Le titre est obligatoire.") @Size(max = 120) String title,
                                  @NotNull @Size(max = 100_000, message = "100 000 caractères maximum.") String content) {}
}
