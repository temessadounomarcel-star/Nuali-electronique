import { create } from 'zustand';
import { catalogApi } from '@/services/api';
import { useCart } from '@/store/cart';
import type { PublicSettings } from '@/types/api';
import { definirDevise } from '@/utils/format';

interface SettingsState {
  settings: PublicSettings | null;
  charger: () => Promise<void>;
}

/** Paramètres publics de la boutique (devise, seuil de livraison offerte, coordonnées…), chargés au démarrage. */
export const useSettings = create<SettingsState>((set) => ({
  settings: null,
  charger: async () => {
    try {
      const s = await catalogApi.settings();
      definirDevise(s.currency);
      useCart.getState().setMax(s.maxQuantityPerItem);
      set({ settings: s });
    } catch {
      /* la boutique reste utilisable avec les valeurs par défaut */
    }
  },
}));
