import type { OrderStatus, PaymentStatus, StockMovementType } from '@/types/api';
import type { Ton } from '@/components/ui/feedback';

let devise = 'DH';
/** Devise d'affichage, fournie par les paramètres publics de la boutique. */
export const definirDevise = (d: string | null | undefined) => {
  if (d) devise = d;
};

const entier = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Montant : sans décimales quand elles sont nulles (« 12 499 DH »), sinon au centime (« 99,90 DH »). */
export function prix(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  if (Number.isNaN(n)) return '—';
  // Les séparateurs Intl sont des espaces insécables : le montant ne se coupe jamais en fin de ligne.
  return `${Number.isInteger(n) ? entier.format(n) : decimal.format(n)}\u00a0${devise}`;
}

/** Les dates du backend sont des instants UTC (ISO 8601). */
export function versDate(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(`${iso}T00:00:00`);
  return new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(iso) ? iso : `${iso}Z`);
}

export function date(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(versDate(iso));
}

export function dateHeure(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(versDate(iso));
}

/** Valeur pour un champ <input type="datetime-local"> (heure locale). */
export function versSaisie(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = versDate(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Saisie locale → instant ISO (UTC) attendu par l'API ; null si vide. */
export function depuisSaisie(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}

export const STATUTS: { valeur: OrderStatus; libelle: string }[] = [
  { valeur: 'PENDING', libelle: 'En attente' },
  { valeur: 'CONFIRMED', libelle: 'Confirmée' },
  { valeur: 'PREPARING', libelle: 'En préparation' },
  { valeur: 'SHIPPED', libelle: 'Expédiée' },
  { valeur: 'DELIVERED', libelle: 'Livrée' },
  { valeur: 'CANCELLED', libelle: 'Annulée' },
];

export const libelleStatut = (s: OrderStatus) => STATUTS.find((x) => x.valeur === s)?.libelle ?? s;

export const tonStatut: Record<OrderStatus, Ton> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  PREPARING: 'cyan',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
};

/** Libellé du bouton qui fait passer une commande au statut donné. */
export const actionStatut: Record<OrderStatus, string> = {
  PENDING: 'Remettre en attente',
  CONFIRMED: 'Confirmer',
  PREPARING: 'Passer en préparation',
  SHIPPED: 'Marquer expédiée',
  DELIVERED: 'Marquer livrée',
  CANCELLED: 'Annuler la commande',
};

export const libellePaiement: Record<PaymentStatus, string> = {
  PENDING: 'À encaisser',
  PAID: 'Payé',
  REFUNDED: 'Remboursé',
  CANCELLED: 'Annulé',
};

export const tonPaiement: Record<PaymentStatus, Ton> = {
  PENDING: 'warning',
  PAID: 'success',
  REFUNDED: 'neutral',
  CANCELLED: 'danger',
};

export const libelleMouvement: Record<StockMovementType, string> = {
  IN: 'Entrée',
  OUT: 'Sortie',
  ADJUSTMENT: 'Inventaire',
  SALE: 'Vente',
  RETURN: 'Retour',
};

export const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;
