package com.nuali.service;

import com.nuali.config.AppProperties;
import com.nuali.exception.BusinessException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stockage local des images (volume Docker). Le type est déterminé par la signature binaire du fichier,
 * jamais par l'extension ou le Content-Type envoyés par le client ; le nom est régénéré (UUID).
 */
@Slf4j
@Service
public class FileStorageService {
    static final long TAILLE_MAX = 5L * 1024 * 1024;
    private static final Pattern NOM_SUR = Pattern.compile("^[A-Za-z0-9._-]{1,200}$");
    private final Path racine;

    public FileStorageService(AppProperties props) {
        this.racine = Path.of(props.uploads().dir()).toAbsolutePath().normalize();
    }

    public String enregistrerImage(MultipartFile fichier, String dossier) {
        if (fichier == null || fichier.isEmpty()) {
            throw new BusinessException("FICHIER_VIDE", "Aucun fichier reçu.");
        }
        if (fichier.getSize() > TAILLE_MAX) {
            throw new BusinessException("FICHIER_TROP_VOLUMINEUX", "L'image dépasse la taille autorisée (5 Mo).");
        }
        try {
            byte[] entete;
            try (InputStream in = fichier.getInputStream()) {
                entete = in.readNBytes(12);
            }
            String extension = detecterExtension(entete);
            if (extension == null) {
                throw new BusinessException("TYPE_FICHIER_INVALIDE", "Format non autorisé : JPEG, PNG, WebP ou GIF uniquement.");
            }
            Path cibleDossier = resoudreDossier(dossier);
            Files.createDirectories(cibleDossier);
            String nom = UUID.randomUUID() + "." + extension;
            try (InputStream in = fichier.getInputStream()) {
                Files.copy(in, cibleDossier.resolve(nom), StandardCopyOption.REPLACE_EXISTING);
            }
            return nom;
        } catch (IOException e) {
            throw new IllegalStateException("Impossible d'enregistrer le fichier", e);
        }
    }

    public void supprimer(String dossier, String fichier) {
        if (fichier == null || !NOM_SUR.matcher(fichier).matches()) {
            return;
        }
        Path cible = resoudreDossier(dossier).resolve(fichier).normalize();
        if (!cible.startsWith(racine)) {
            return;
        }
        try {
            Files.deleteIfExists(cible);
        } catch (IOException e) {
            log.warn("Impossible de supprimer {} : {}", cible, e.getMessage());
        }
    }

    private Path resoudreDossier(String dossier) {
        Path p = racine.resolve(dossier).normalize();
        if (!p.startsWith(racine) || !NOM_SUR.matcher(dossier).matches()) {
            throw new IllegalArgumentException("Dossier invalide");
        }
        return p;
    }

    static String detecterExtension(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        if (b.length >= 4 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return "gif";
        }
        return null;
    }
}
