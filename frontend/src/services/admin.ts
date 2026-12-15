import { http, multipart, params } from '@/services/http';
import type * as T from '@/types/api';

/** Appels de l'administration (/api/admin). Chaque route est protégée côté serveur par une permission. */
const d = <R>(p: Promise<{ data: R }>) => p.then((r) => r.data);

export const adminApi = {
  dashboard: () => d(http.get<T.Dashboard>('/admin/dashboard')),
  audit: (q: { q?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.AuditDto>>('/admin/audit', { params: params(q) })),

  // Catégories et caractéristiques
  categories: () => d(http.get<T.CategoryAdmin[]>('/admin/categories')),
  createCategory: (r: T.CategoryRequest, image?: File | null) =>
    d(http.post<T.CategoryAdmin>('/admin/categories', multipart(r, { image }))),
  updateCategory: (id: number, r: T.CategoryRequest, image?: File | null) =>
    d(http.put<T.CategoryAdmin>(`/admin/categories/${id}`, multipart(r, { image }))),
  deleteCategory: (id: number) => d(http.delete<void>(`/admin/categories/${id}`)),
  reorderCategories: (parentId: number | null, ids: number[]) =>
    d(http.put<void>('/admin/categories/order', { parentId, ids })),
  categoryAttributes: (id: number) =>
    d(http.get<T.CategoryAttribute[]>(`/admin/categories/${id}/attributes`)),
  setCategoryAttributes: (
    id: number,
    items: { attributeId: number; position: number; required: boolean }[],
  ) => d(http.put<T.CategoryAttribute[]>(`/admin/categories/${id}/attributes`, { items })),
  attributes: () => d(http.get<T.AttributeDto[]>('/admin/attributes')),
  createAttribute: (r: T.AttributeRequest) => d(http.post<T.AttributeDto>('/admin/attributes', r)),
  updateAttribute: (id: number, r: T.AttributeRequest) =>
    d(http.put<T.AttributeDto>(`/admin/attributes/${id}`, r)),
  deleteAttribute: (id: number) => d(http.delete<void>(`/admin/attributes/${id}`)),

  // Marques et bannières
  brands: () => d(http.get<T.BrandAdmin[]>('/admin/brands')),
  createBrand: (r: object, logo?: File | null) =>
    d(http.post<T.BrandAdmin>('/admin/brands', multipart(r, { logo }))),
  updateBrand: (id: number, r: object, logo?: File | null) =>
    d(http.put<T.BrandAdmin>(`/admin/brands/${id}`, multipart(r, { logo }))),
  deleteBrand: (id: number) => d(http.delete<void>(`/admin/brands/${id}`)),
  banners: () => d(http.get<T.BannerAdmin[]>('/admin/banners')),
  createBanner: (r: object, image?: File | null) =>
    d(http.post<T.BannerAdmin>('/admin/banners', multipart(r, { image }))),
  updateBanner: (id: number, r: object, image?: File | null) =>
    d(http.put<T.BannerAdmin>(`/admin/banners/${id}`, multipart(r, { image }))),
  deleteBanner: (id: number) => d(http.delete<void>(`/admin/banners/${id}`)),

  // Produits
  products: (q: {
    q?: string;
    categoryId?: number;
    brandId?: number;
    active?: boolean;
    sort?: string;
    page?: number;
    size?: number;
  }) => d(http.get<T.PageResponse<T.ProductAdminRow>>('/admin/products', { params: params(q) })),
  product: (id: number) => d(http.get<T.ProductAdminDetail>(`/admin/products/${id}`)),
  createProduct: (r: T.ProductRequest) => d(http.post<T.ProductAdminDetail>('/admin/products', r)),
  updateProduct: (id: number, r: T.ProductRequest) =>
    d(http.put<T.ProductAdminDetail>(`/admin/products/${id}`, r)),
  activateProduct: (id: number, active: boolean) =>
    d(http.patch<T.ProductAdminDetail>(`/admin/products/${id}/active`, { active })),
  deleteProduct: (id: number) => d(http.delete<{ deleted: boolean }>(`/admin/products/${id}`)),
  addImages: (id: number, files: File[]) =>
    d(http.post<T.ImageDto[]>(`/admin/products/${id}/images`, multipart(undefined, { files }))),
  deleteImage: (id: number, imageId: number) =>
    d(http.delete<T.ImageDto[]>(`/admin/products/${id}/images/${imageId}`)),
  orderImages: (id: number, ids: number[]) =>
    d(http.put<T.ImageDto[]>(`/admin/products/${id}/images/order`, { ids })),
  setVariantImage: (id: number, variantId: number, file: File) =>
    d(
      http.post<T.VariantAdmin>(
        `/admin/products/${id}/variants/${variantId}/image`,
        multipart(undefined, { file }),
      ),
    ),
  deleteVariantImage: (id: number, variantId: number) =>
    d(http.delete<T.VariantAdmin>(`/admin/products/${id}/variants/${variantId}/image`)),
  addDescriptionImages: (id: number, files: File[]) =>
    d(http.post<T.ImageDto[]>(`/admin/products/${id}/description-images`, multipart(undefined, { files }))),
  deleteDescriptionImage: (id: number, imageId: number) =>
    d(http.delete<T.ImageDto[]>(`/admin/products/${id}/description-images/${imageId}`)),
  orderDescriptionImages: (id: number, ids: number[]) =>
    d(http.put<T.ImageDto[]>(`/admin/products/${id}/description-images/order`, { ids })),

  // Pages du site (super administrateur)
  sitePages: () => d(http.get<T.SitePage[]>('/admin/pages')),
  saveSitePage: (slug: string, r: { title: string; content: string }) =>
    d(http.put<T.SitePage>(`/admin/pages/${encodeURIComponent(slug)}`, r)),

  // Stocks
  stock: (q: { q?: string; status?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.StockRow>>('/admin/stock', { params: params(q) })),
  stockSummary: () => d(http.get<{ outOfStock: number; lowStock: number }>('/admin/stock/summary')),
  movements: (q: { variantId?: number; type?: string; q?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.Movement>>('/admin/stock/movements', { params: params(q) })),
  move: (r: { variantId: number; type: T.StockMovementType; quantity: number; reason?: string }) =>
    d(http.post<T.Movement>('/admin/stock/movements', r)),

  // Commandes
  orders: (q: { status?: string; q?: string; from?: string; to?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.OrderSummary>>('/admin/orders', { params: params(q) })),
  order: (id: number) => d(http.get<T.OrderDetail>(`/admin/orders/${id}`)),
  orderStatus: (id: number, status: T.OrderStatus, note?: string) =>
    d(http.post<T.OrderDetail>(`/admin/orders/${id}/status`, { status, note })),
  orderPayment: (id: number, status: T.PaymentStatus, transactionRef?: string) =>
    d(http.post<T.OrderDetail>(`/admin/orders/${id}/payment`, { status, transactionRef })),

  // Clients
  customers: (q: { q?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.CustomerRow>>('/admin/customers', { params: params(q) })),
  customer: (id: number) => d(http.get<T.CustomerDetail>(`/admin/customers/${id}`)),
  activateCustomer: (id: number, active: boolean) =>
    d(http.patch<T.CustomerRow>(`/admin/customers/${id}/active`, { active })),

  // Promotions et codes promo
  promotions: () => d(http.get<T.PromotionDto[]>('/admin/promotions')),
  createPromotion: (r: object) => d(http.post<T.PromotionDto>('/admin/promotions', r)),
  updatePromotion: (id: number, r: object) => d(http.put<T.PromotionDto>(`/admin/promotions/${id}`, r)),
  deletePromotion: (id: number) => d(http.delete<void>(`/admin/promotions/${id}`)),
  coupons: () => d(http.get<T.CouponDto[]>('/admin/coupons')),
  createCoupon: (r: object) => d(http.post<T.CouponDto>('/admin/coupons', r)),
  updateCoupon: (id: number, r: object) => d(http.put<T.CouponDto>(`/admin/coupons/${id}`, r)),
  deleteCoupon: (id: number) => d(http.delete<void>(`/admin/coupons/${id}`)),

  // Avis
  reviews: (q: { status?: string; page?: number }) =>
    d(http.get<T.PageResponse<T.ReviewAdmin>>('/admin/reviews', { params: params(q) })),
  reviewStatus: (id: number, status: T.ReviewStatus) =>
    d(http.patch<void>(`/admin/reviews/${id}/status`, { status })),
  deleteReview: (id: number) => d(http.delete<void>(`/admin/reviews/${id}`)),

  // Livraison et paramètres
  zones: () => d(http.get<T.ZoneAdmin[]>('/admin/delivery-zones')),
  createZone: (r: object) => d(http.post<T.ZoneAdmin>('/admin/delivery-zones', r)),
  updateZone: (id: number, r: object) => d(http.put<T.ZoneAdmin>(`/admin/delivery-zones/${id}`, r)),
  deleteZone: (id: number) => d(http.delete<void>(`/admin/delivery-zones/${id}`)),
  settings: () => d(http.get<Record<string, string>>('/admin/settings')),
  saveSettings: (values: Record<string, string>) =>
    d(http.put<Record<string, string>>('/admin/settings', { values })),

  // Personnel, rôles, permissions
  staff: () => d(http.get<T.StaffDto[]>('/admin/staff')),
  createStaff: (r: object) => d(http.post<T.StaffDto>('/admin/staff', r)),
  updateStaff: (id: number, r: object) => d(http.put<T.StaffDto>(`/admin/staff/${id}`, r)),
  deleteStaff: (id: number) => d(http.delete<void>(`/admin/staff/${id}`)),
  roles: () => d(http.get<T.RoleDto[]>('/admin/roles')),
  permissions: () => d(http.get<T.PermissionDto[]>('/admin/permissions')),
  createRole: (r: object) => d(http.post<T.RoleDto>('/admin/roles', r)),
  updateRole: (id: number, r: object) => d(http.put<T.RoleDto>(`/admin/roles/${id}`, r)),
  deleteRole: (id: number) => d(http.delete<void>(`/admin/roles/${id}`)),
};
