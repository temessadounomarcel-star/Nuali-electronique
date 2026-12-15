import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuth } from '@/store/auth';
import type { AuthResponse, StockProblem } from '@/types/api';

/** En-tête exigé par le backend pour /api/auth/refresh (protection CSRF complémentaire). */
const CLIENT_HEADER = { 'X-Nuali-Client': 'web' };

export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: CLIENT_HEADER,
  timeout: 30000,
});

http.interceptors.request.use((config) => {
  const token = useAuth.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let renouvellement: Promise<string | null> | null = null;

/** Renouvelle la session à partir du cookie HttpOnly ; un seul appel à la fois. */
export function renouvelerSession(): Promise<string | null> {
  if (!renouvellement) {
    renouvellement = axios
      .post<AuthResponse>('/api/auth/refresh', null, { withCredentials: true, headers: CLIENT_HEADER })
      .then((r) => {
        useAuth.getState().setSession(r.data);
        return r.data.accessToken;
      })
      .catch(() => {
        useAuth.getState().clear();
        return null;
      })
      .finally(() => {
        renouvellement = null;
      });
  }
  return renouvellement;
}

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const etaitConnecte = Boolean(useAuth.getState().accessToken);
    if (
      error.response?.status === 401 &&
      config &&
      !config._retry &&
      etaitConnecte &&
      !config.url?.startsWith('/auth/')
    ) {
      config._retry = true;
      const token = await renouvelerSession();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return http(config);
      }
    }
    return Promise.reject(error);
  },
);

/** Erreur au format RFC 7807 renvoyée par le backend. */
export interface ApiProblem {
  status?: number;
  code?: string;
  detail?: string;
  erreurs?: Record<string, string>;
  problemes?: StockProblem[];
}

export function probleme(err: unknown): ApiProblem {
  if (axios.isAxiosError(err)) {
    if (!err.response) return { detail: 'Serveur injoignable. Vérifiez votre connexion puis réessayez.' };
    const data = err.response.data;
    if (data && typeof data === 'object') return { status: err.response.status, ...(data as ApiProblem) };
    return { status: err.response.status };
  }
  return {};
}

export function messageErreur(err: unknown, defaut = 'Une erreur est survenue. Réessayez.'): string {
  const p = probleme(err);
  if (p.erreurs && Object.keys(p.erreurs).length > 0) {
    return `${p.detail ?? 'Champs invalides'} : ${Object.values(p.erreurs).join(' ')}`;
  }
  return p.detail ?? defaut;
}

/** Construit une requête multipart avec une partie JSON « data » (attendue par le backend). */
export function multipart(data: unknown, fichiers: Record<string, File | File[] | null | undefined> = {}) {
  const form = new FormData();
  if (data !== undefined) form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  for (const [nom, valeur] of Object.entries(fichiers)) {
    if (!valeur) continue;
    (Array.isArray(valeur) ? valeur : [valeur]).forEach((f) => form.append(nom, f));
  }
  return form;
}

/** Nettoie les paramètres de requête (supprime vides et undefined). */
export function params(obj: object): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v as string | number | boolean;
  }
  return out;
}
