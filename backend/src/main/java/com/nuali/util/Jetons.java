package com.nuali.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

public final class Jetons {
    private static final SecureRandom RANDOM = new SecureRandom();
    /** Sans caractères ambigus (0/O, 1/I). */
    private static final char[] ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();

    private Jetons() {}

    /** Jeton aléatoire de 256 bits, encodé en base64 URL. */
    public static String aleatoire() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** Code de suivi non devinable (ex. NE-7K2MQ-9XH4T-PAB3C), environ 75 bits d'entropie. */
    public static String codeSuivi() {
        StringBuilder sb = new StringBuilder("NE");
        for (int bloc = 0; bloc < 3; bloc++) {
            sb.append('-').append(code(5));
        }
        return sb.toString();
    }

    /** Suite aléatoire lisible de {@code n} caractères. */
    public static String code(int n) {
        StringBuilder sb = new StringBuilder(n);
        for (int i = 0; i < n; i++) {
            sb.append(ALPHABET[RANDOM.nextInt(ALPHABET.length)]);
        }
        return sb.toString();
    }

    public static String sha256(String valeur) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(valeur.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
