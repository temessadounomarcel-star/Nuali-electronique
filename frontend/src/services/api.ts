import { http, multipart, params } from '@/services/http';
import type * as T from '@/types/api';

/** Appels à l'API NUALI, regroupés par domaine. Chaque fonction renvoie directement le corps de la réponse. */
const d = <R>(p: Promise<{ data: R }>) => p.then((r) => r.data);

// ------------------------------------------------------------------ Authentification
export const authApi = {
  /** Connexion unique : client, personnel ou livreur (le serveur oriente selon le rôle du compte). */
  login: (email: string, password: string) =>
    d(http.post<T.AuthResponse>('/auth/login', { email, password })),
  google: (credential: string) => d(http.post<T.AuthResponse>('/auth/google', { credential })),
  googleConfig: () => d(http.get<{ clientId?: string | null }>('/auth/google/config')),
  register: (body: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
  }) => d(http.post<T.RegisterResponse>('/auth/register', body)),
  verifyEmail: (token: string) => d(http.post<T.AuthResponse>('/auth/email/verify', { token })),
  resendVerification: (email: string) => d(http.post<void>('/auth/email/resend', { email })),
  logout: () => d(http.post<void>('/auth/logout')),
  me: () => d(http.get<T.AuthUser>('/auth/me')),
  updateProfile: (body: { firstName: string; lastName: string; phone?: string }) =>
    d(http.put<T.AuthUser>('/auth/profile', body)),
  uploadAvatar: (file: File) => d(http.post<T.AuthUser>('/auth/avatar', multipart(undefined, { file }))),
  deleteAvatar: () => d(http.delete<T.AuthUser>('/auth/avatar')),
  changePassword: (currentPassword: string, newPassword: string) =>
    d(http.put<T.AuthResponse>('/auth/password', { currentPassword, newPassword })),
  forgotPassword: (email: string) => d(http.post<void>('/auth/password/forgot', { email })),
  resetPassword: (token: string, password: string) =>
    d(http.post<void>('/auth/password/reset', { token, password })),
};

// ------------------------------------------------------------------ Catalogue public
export interface ProductQuery {
  q?: string;
  category?: string;
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  promo?: boolean;
  sort?: string;
  page?: number;
  size?: number;
  attrs?: Record<string, string[]>;
}

/** Sérialise une recherche catalogue : marques répétées, caractéristiques en attr.<code>. */
export function productSearchParams(query: ProductQuery): URLSearchParams {
  const { brand, attrs, ...rest } = query;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params(rest))) sp.append(k, String(v));
  brand?.forEach((b) => sp.append('brand', b));
  for (const [code, valeurs] of Object.entries(attrs ?? {}))
    valeurs.forEach((v) => sp.append(`attr.${code}`, v));
  return sp;
}

export const catalogApi = {
  home: () => d(http.get<T.HomeData>('/catalog/home')),
  categories: () => d(http.get<T.CategoryNode[]>('/catalog/categories')),
  category: (slug: string) =>
    d(http.get<T.CategoryDetail>(`/catalog/categories/${encodeURIComponent(slug)}`)),
  brands: () => d(http.get<T.Brand[]>('/catalog/brands')),
  products: (q: ProductQuery) =>
    d(http.get<T.PageResponse<T.ProductCard>>('/catalog/products', { params: productSearchParams(q) })),
  facets: (q: ProductQuery) =>
    d(http.get<T.Facets>('/catalog/products/facets', { params: productSearchParams(q) })),
  product: (slug: string) => d(http.get<T.ProductDetail>(`/catalog/products/${encodeURIComponent(slug)}`)),
  similar: (slug: string) =>
    d(http.get<T.ProductCard[]>(`/catalog/products/${encodeURIComponent(slug)}/similar`)),
  reviews: (slug: string, page = 0) =>
    d(
      http.get<T.PageResponse<T.Review>>(`/catalog/products/${encodeURIComponent(slug)}/reviews`, {
        params: { page },
      }),
    ),
  reviewSummary: (slug: string) =>
    d(http.get<T.ReviewSummary>(`/catalog/products/${encodeURIComponent(slug)}/reviews/summary`)),
  suggest: (q: string) => d(http.get<T.Suggestions>('/catalog/search/suggest', { params: { q } })),
  zones: () => d(http.get<T.Zone[]>('/catalog/delivery-zones')),
  settings: () => d(http.get<T.PublicSettings>('/catalog/settings')),
  page: (slug: string) => d(http.get<T.SitePage>(`/catalog/pages/${encodeURIComponent(slug)}`)),
};

// ------------------------------------------------------------------ Panier, commande, suivi
export const shopApi = {
  quote: (items: T.CartItem[], zoneId?: number | null, couponCode?: string | null) =>
    d(
      http.post<T.CartQuote>('/cart/quote', {
        items,
        zoneId: zoneId ?? null,
        couponCode: couponCode || null,
      }),
    ),
  checkout: (body: T.CheckoutRequest) => d(http.post<T.OrderDetail>('/checkout', body)),
  track: (code: string) => d(http.get<T.OrderDetail>(`/orders/track/${encodeURIComponent(code)}`)),
};

// ------------------------------------------------------------------ Espace client
export const meApi = {
  orders: (page = 0) => d(http.get<T.PageResponse<T.OrderSummary>>('/me/orders', { params: { page } })),
  order: (id: number) => d(http.get<T.OrderDetail>(`/me/orders/${id}`)),
  cancelOrder: (id: number, reason?: string) =>
    d(http.post<T.OrderDetail>(`/me/orders/${id}/cancel`, { reason })),
  cart: () => d(http.get<{ items: T.CartItem[] }>('/me/cart')),
  saveCart: (items: T.CartItem[]) => d(http.put<{ items: T.CartItem[] }>('/me/cart', { items })),
  addresses: () => d(http.get<T.Address[]>('/me/addresses')),
  createAddress: (a: T.AddressRequest) => d(http.post<T.Address>('/me/addresses', a)),
  updateAddress: (id: number, a: T.AddressRequest) => d(http.put<T.Address>(`/me/addresses/${id}`, a)),
  deleteAddress: (id: number) => d(http.delete<void>(`/me/addresses/${id}`)),
  defaultAddress: (id: number) => d(http.post<T.Address>(`/me/addresses/${id}/default`)),
  favorites: () => d(http.get<T.ProductCard[]>('/me/favorites')),
  favoriteIds: () => d(http.get<number[]>('/me/favorites/ids')),
  addFavorite: (productId: number) => d(http.put<void>(`/me/favorites/${productId}`)),
  removeFavorite: (productId: number) => d(http.delete<void>(`/me/favorites/${productId}`)),
  myReview: (productId: number) =>
    http.get<T.MyReview>(`/me/reviews/${productId}`).then((r) => (r.status === 204 ? null : r.data)),
  postReview: (body: { productId: number; rating: number; title?: string; comment?: string }) =>
    d(http.post<T.MyReview>('/me/reviews', body)),
  deleteReview: (productId: number) => d(http.delete<void>(`/me/reviews/${productId}`)),
};
