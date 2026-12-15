import { create } from 'zustand';
import type { AuthResponse, AuthUser } from '@/types/api';

/**
 * Session : le jeton d'accès reste en mémoire (jamais dans localStorage). Au rechargement de la page,
 * la session est restaurée via le cookie HttpOnly de renouvellement (voir services/http.ts).
 */
interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  ready: boolean;
  setSession: (r: AuthResponse) => void;
  setUser: (u: AuthUser) => void;
  clear: () => void;
  setReady: () => void;
}

/**
 * Simple indicateur (aucun jeton, aucune donnée personnelle) : une session a peut-être été ouverte dans ce navigateur.
 * Évite d’appeler /api/auth/refresh (réponse 401) à chaque visite d’un visiteur anonyme.
 */
const MARQUEUR = 'nuali-session';
const marquer = (actif: boolean) => {
  try {
    if (actif) localStorage.setItem(MARQUEUR, '1');
    else localStorage.removeItem(MARQUEUR);
  } catch {
    /* stockage indisponible : sans effet */
  }
};
export const sessionPossible = () => {
  try {
    return localStorage.getItem(MARQUEUR) === '1';
  } catch {
    return true;
  }
};

export const useAuth = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  ready: false,
  setSession: (r) => {
    marquer(true);
    set({ accessToken: r.accessToken, user: r.user });
  },
  setUser: (user) => set({ user }),
  clear: () => {
    marquer(false);
    set({ accessToken: null, user: null });
  },
  setReady: () => set({ ready: true }),
}));
