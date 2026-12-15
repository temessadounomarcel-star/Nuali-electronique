import { create } from 'zustand';
import { catalogApi } from '@/services/api';
import type { CategoryNode } from '@/types/api';

interface CategoriesState {
  arbre: CategoryNode[];
  charge: boolean;
  charger: () => Promise<void>;
}

/** Arborescence des catégories actives, partagée par l'en-tête, le pied de page et le catalogue. */
export const useCategories = create<CategoriesState>((set, get) => ({
  arbre: [],
  charge: false,
  charger: async () => {
    if (get().charge) return;
    try {
      set({ arbre: await catalogApi.categories(), charge: true });
    } catch {
      /* nouvel essai au prochain affichage */
    }
  },
}));
