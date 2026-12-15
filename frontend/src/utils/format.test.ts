import { describe, expect, it } from 'vitest';
import { definirDevise, depuisSaisie, prix, versDate, versSaisie } from './format';

const normaliser = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('format', () => {
  it('affiche les montants sans décimales inutiles, avec la devise de la boutique', () => {
    definirDevise('DH');
    expect(normaliser(prix(12499))).toBe('12 499 DH');
    expect(normaliser(prix(99.9))).toBe('99,90 DH');
    expect(prix(null)).toBe('—');
    definirDevise('€');
    expect(normaliser(prix(5))).toBe('5 €');
    definirDevise('DH');
  });

  it('insère des espaces insécables (montant jamais coupé)', () => {
    expect(prix(1500)).not.toMatch(/ /);
  });

  it('interprète les instants du serveur en UTC et convertit les saisies', () => {
    expect(versDate('2026-12-01T10:00:00Z').toISOString()).toBe('2026-12-01T10:00:00.000Z');
    expect(versDate('2026-12-01T10:00:00').toISOString()).toBe('2026-12-01T10:00:00.000Z');
    const iso = '2026-12-01T10:30:00.000Z';
    expect(depuisSaisie(versSaisie(iso))).toBe(iso);
    expect(depuisSaisie('')).toBeNull();
  });
});
