import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, CartLine } from '@/types/api';

/** Plafond par défaut ; la valeur réelle vient des paramètres de la boutique et le serveur la vérifie toujours. */
export const MAX_PAR_ARTICLE = 10;

/**
 * Ligne du panier : seule la variante et la quantité font foi. Les champs d'affichage servent à l'aperçu ;
 * le serveur recalcule toujours prix, promotions et disponibilités (POST /api/cart/quote).
 */
export interface CartEntry extends CartItem {
  slug: string;
  name: string;
  variantName: string;
  image: string | null;
  price: number;
}

interface CartState {
  items: CartEntry[];
  drawerOpen: boolean;
  max: number;
  /** Ajoute (ou cumule) ; renvoie la quantité réellement ajoutée après plafonnement. */
  ajouter: (item: CartEntry) => number;
  setQuantite: (variantId: number, quantity: number) => void;
  retirer: (variantId: number) => void;
  vider: () => void;
  remplacer: (items: CartEntry[]) => void;
  synchroniser: (lignes: CartLine[]) => void;
  setMax: (max: number) => void;
  ouvrir: () => void;
  fermer: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => {
      const borner = (q: number) => Math.max(1, Math.min(get().max, Math.floor(q)));
      return {
        items: [],
        drawerOpen: false,
        max: MAX_PAR_ARTICLE,
        ajouter: (item) => {
          const existant = get().items.find((i) => i.variantId === item.variantId);
          const avant = existant?.quantity ?? 0;
          const apres = Math.min(get().max, avant + Math.max(1, item.quantity));
          set({
            items: existant
              ? get().items.map((i) =>
                  i.variantId === item.variantId ? { ...i, ...item, quantity: apres } : i,
                )
              : [...get().items, { ...item, quantity: apres }],
          });
          return apres - avant;
        },
        setQuantite: (variantId, quantity) =>
          set({
            items: get().items.map((i) =>
              i.variantId === variantId ? { ...i, quantity: borner(quantity) } : i,
            ),
          }),
        retirer: (variantId) => set({ items: get().items.filter((i) => i.variantId !== variantId) }),
        vider: () => set({ items: [] }),
        remplacer: (items) => set({ items }),
        // Reporte les informations à jour du serveur (nom, prix, quantité plafonnée au stock disponible).
        synchroniser: (lignes) => {
          const parId = new Map(lignes.map((l) => [l.variantId, l]));
          let change = false;
          const items = get().items.map((i) => {
            const l = parId.get(i.variantId);
            if (!l) return i;
            const maj: CartEntry = {
              ...i,
              quantity: l.available && l.quantity > 0 ? l.quantity : i.quantity,
              slug: l.productSlug,
              name: l.productName,
              variantName: l.variantName,
              image: l.image ?? null,
              price: l.unitPrice,
            };
            if (
              maj.quantity !== i.quantity ||
              maj.price !== i.price ||
              maj.name !== i.name ||
              maj.image !== i.image
            )
              change = true;
            return maj;
          });
          if (change) set({ items });
        },
        setMax: (max) => set({ max: Math.max(1, max) }),
        ouvrir: () => set({ drawerOpen: true }),
        fermer: () => set({ drawerOpen: false }),
      };
    },
    { name: 'nuali-cart', partialize: (s) => ({ items: s.items }) },
  ),
);

export const versRequete = (items: CartItem[]): CartItem[] =>
  items.map(({ variantId, quantity }) => ({ variantId, quantity }));

export const nombreArticles = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);

/** Fusion panier local / panier enregistré : on garde la plus grande quantité de chaque variante. */
export function fusionnerPaniers(local: CartItem[], serveur: CartItem[]): CartItem[] {
  const m = new Map<number, number>();
  for (const i of [...serveur, ...local]) m.set(i.variantId, Math.max(m.get(i.variantId) ?? 0, i.quantity));
  return [...m.entries()].map(([variantId, quantity]) => ({ variantId, quantity }));
}
