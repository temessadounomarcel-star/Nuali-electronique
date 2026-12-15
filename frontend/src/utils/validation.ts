import { z } from 'zod';

/** Mêmes règles que le backend (@Telephone et @MotDePasseFort). */
export const schemaTelephone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, 'Numéro invalide (8 à 15 chiffres, + facultatif).'));

/** Téléphone facultatif : vide accepté (envoyé comme absent). */
export const schemaTelephoneFacultatif = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .pipe(z.string().regex(/^(\+?[0-9]{8,15})?$/, 'Numéro invalide (8 à 15 chiffres, + facultatif).'));

export const schemaMotDePasse = z
  .string()
  .min(8, '8 caractères minimum.')
  .max(100)
  .regex(/[A-Za-z]/, 'Au moins une lettre.')
  .regex(/[0-9]/, 'Au moins un chiffre.');

export const schemaEmail = z
  .string()
  .trim()
  .min(1, "L'e-mail est obligatoire.")
  .email('E-mail invalide.')
  .max(190);

export const vide = (v: string | undefined | null) => (v && v.trim() ? v.trim() : undefined);
