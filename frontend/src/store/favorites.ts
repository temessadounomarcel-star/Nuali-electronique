import { toast } from 'sonner';
import { create } from 'zustand';
import { meApi } from '@/services/api';
import { messageErreur } from '@/services/http';

interface FavoritesState {
  ids: Set<number>;
  charge: boolean;
  charger: () => Promise<void>;
  basculer: (productId: number) => Promise<boolean | undefined>;
  vider: () => void;
}

/** Favoris du client connecté, enregistrés côté serveur. */
export const useFavorites = create<FavoritesState>((set, get) => ({
  ids: new Set(),
  charge: false,
  charger: async () => {
    try {
      const ids = await meApi.favoriteIds();
      set({ ids: new Set(ids), charge: true });
    } catch {
      set({ charge: true });
    }
  },
  basculer: async (productId) => {
    const avait = get().ids.has(productId);
    try {
      if (avait) await meApi.removeFavorite(productId);
      else await meApi.addFavorite(productId);
      const ids = new Set(get().ids);
      if (avait) ids.delete(productId);
      else ids.add(productId);
      set({ ids });
      return !avait;
    } catch (e) {
      toast.error(messageErreur(e));
      return undefined;
    }
  },
  vider: () => set({ ids: new Set(), charge: false }),
}));
