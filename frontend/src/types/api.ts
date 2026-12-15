/** Types des réponses de l'API NUALI (miroir des DTO Java). Les champs nuls sont omis par le backend (non_null). */

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ------------------------------------------------------------------ Authentification
export type LoginSpace = 'CUSTOMER' | 'STAFF';

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  /** URL de la photo de profil ; null : initiales. */
  avatar: string | null;
  role: string;
  roleName: string;
  /** Explication du rôle (personnel uniquement). */
  roleDescription: string | null;
  staff: boolean;
  permissions: string[];
  /** Ce que le rôle permet, regroupé par domaine (personnel uniquement). */
  permissionDetails: { code: string; name: string; group: string }[];
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface RegisterResponse {
  email: string;
  message: string;
}

// ------------------------------------------------------------------ Catalogue
export interface CategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface CategoryNode extends CategoryRef {
  icon: string | null;
  image: string | null;
  description: string | null;
  productCount: number;
  children: CategoryNode[];
}

export interface CategoryDetail extends CategoryRef {
  icon: string | null;
  image: string | null;
  description: string | null;
  breadcrumb: CategoryRef[];
  children: CategoryNode[];
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  website: string | null;
  productCount: number;
}

export interface PromoInfo {
  name: string;
  type: DiscountType;
  value: number;
  endsAt: string;
}

export interface ProductCard {
  id: number;
  slug: string;
  name: string;
  reference: string;
  brand: string | null;
  category: string | null;
  image: string | null;
  price: number;
  finalPrice: number;
  discountPercent: number;
  promotion: PromoInfo | null;
  inStock: boolean;
  stock: number;
  rating: number | null;
  ratingCount: number;
  isNew: boolean;
  featured: boolean;
  variantCount: number;
  defaultVariantId: number | null;
}

export interface ImageDto {
  id: number;
  url: string;
  alt: string | null;
}

export interface Variant {
  id: number;
  name: string;
  sku: string | null;
  /** Photo propre à la variante ; null : elle reprend les photos du produit. */
  image: string | null;
  price: number;
  finalPrice: number;
  stock: number;
  inStock: boolean;
}

export interface Spec {
  code: string;
  name: string;
  value: string;
}

export interface ProductDetail {
  id: number;
  slug: string;
  name: string;
  reference: string;
  shortDescription: string | null;
  description: string | null;
  brand: Brand | null;
  breadcrumb: CategoryRef[];
  images: ImageDto[];
  /** Images affichées sous le texte de la description. */
  descriptionImages: ImageDto[];
  variants: Variant[];
  specs: Spec[];
  price: number;
  finalPrice: number;
  discountPercent: number;
  promotion: PromoInfo | null;
  warrantyMonths: number;
  inStock: boolean;
  stock: number;
  rating: number | null;
  ratingCount: number;
  isNew: boolean;
}

export interface FacetBrand {
  slug: string;
  name: string;
  count: number;
}

export interface FacetAttribute {
  code: string;
  name: string;
  unit: string | null;
  /** value : valeur brute envoyée au filtre ; label : valeur affichée (unité, Oui/Non). */
  values: { value: string; label?: string; count: number }[];
}

export interface Facets {
  brands: FacetBrand[];
  minPrice: number | null;
  maxPrice: number | null;
  attributes: FacetAttribute[];
  total: number;
}

export interface Suggestions {
  products: ProductCard[];
  categories: CategoryRef[];
  brands: Brand[];
}

export interface BannerDto {
  id: number;
  title: string;
  subtitle: string | null;
  image: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
}

export interface HomeData {
  banners: BannerDto[];
  categories: CategoryNode[];
  featured: ProductCard[];
  newest: ProductCard[];
  bestSellers: ProductCard[];
  promotions: ProductCard[];
  brands: Brand[];
}

export interface Review {
  id: number;
  rating: number;
  title: string | null;
  comment: string | null;
  author: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface ReviewSummary {
  average: number | null;
  count: number;
  distribution: number[];
}

export interface Zone {
  id: number;
  name: string;
  fee: number;
  delayLabel: string | null;
}

export interface PublicSettings {
  storeName: string;
  currency: string;
  freeShippingThreshold: number | null;
  maxQuantityPerItem: number;
  contactEmail: string | null;
  contactPhone: string | null;
  contactAddress: string | null;
  openingHours: string | null;
  announcement: string | null;
}

// ------------------------------------------------------------------ Panier et commandes
export interface CartItem {
  variantId: number;
  quantity: number;
}

export interface CartLine {
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  variantName: string;
  sku: string | null;
  image: string | null;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  requestedQuantity: number;
  maxQuantity: number;
  lineTotal: number;
  available: boolean;
  message: string | null;
}

export interface CouponResult {
  code: string;
  valid: boolean;
  message: string | null;
  discount: number;
}

export interface CartQuote {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  discount: number;
  coupon: CouponResult | null;
  shippingFee: number;
  freeShipping: boolean;
  freeShippingThreshold: number | null;
  total: number;
  currency: string;
}

export interface StockProblem {
  variantId: number;
  productName: string;
  variantName: string;
  requested: number;
  available: number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'CANCELLED';

export interface CheckoutRequest {
  items: CartItem[];
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  zoneId: number;
  notes?: string;
  couponCode?: string | null;
  saveAddress: boolean;
}

export interface OrderItem {
  productId: number | null;
  productSlug: string | null;
  productName: string;
  variantName: string;
  sku: string | null;
  image: string | null;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Payment {
  method: string;
  status: PaymentStatus;
  amount: number;
  paidAt: string | null;
  transactionRef: string | null;
}

export interface StatusEntry {
  status: OrderStatus;
  label: string;
  note: string | null;
  by: string | null;
  createdAt: string;
}

export interface OrderSummary {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  statusLabel: string;
  total: number;
  itemCount: number;
  createdAt: string;
  customerName: string;
  email: string;
  paymentStatus: PaymentStatus | null;
  guest: boolean;
}

export interface OrderDetail {
  id: number;
  orderNumber: string;
  trackingCode: string;
  status: OrderStatus;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  deliveryZone: string | null;
  notes: string | null;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  total: number;
  payment: Payment | null;
  history: StatusEntry[];
  nextStatuses: OrderStatus[];
  cancellable: boolean;
  cancelReason: string | null;
  userId: number | null;
}

// ------------------------------------------------------------------ Compte client
export interface Address {
  id: number;
  label: string | null;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  zoneId: number | null;
  zoneName: string | null;
  isDefault: boolean;
}

export type AddressRequest = Omit<Address, 'id' | 'zoneName'>;

export interface MyReview {
  id: number;
  productId: number;
  rating: number;
  title: string | null;
  comment: string | null;
  status: string;
  createdAt: string;
}

// ------------------------------------------------------------------ Administration
export type DiscountType = 'PERCENT' | 'FIXED';
export type AttributeType = 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT';
export type StockMovementType = 'IN' | 'OUT' | 'ADJUSTMENT' | 'SALE' | 'RETURN';
export type ReviewStatus = 'PUBLISHED' | 'HIDDEN';

export interface Dashboard {
  kpis: {
    revenue30d: number;
    revenueCollected: number;
    orders30d: number;
    ordersTotal: number;
    pendingOrders: number;
    customers: number;
    products: number;
    activeProducts: number;
    outOfStock: number;
    lowStock: number;
  };
  sales: { day: string; orders: number; amount: number }[];
  topProducts: { productId: number; name: string; quantity: number; amount: number }[];
  recentOrders: OrderSummary[];
  statusCounts: { status: OrderStatus; label: string; count: number }[];
}

export interface CategoryAdmin {
  id: number;
  parentId: number | null;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  icon: string | null;
  position: number;
  active: boolean;
  productCount: number;
  children: CategoryAdmin[];
}

export interface CategoryRequest {
  parentId: number | null;
  name: string;
  slug: string;
  description: string;
  icon: string;
  position: number;
  active: boolean;
  removeImage: boolean;
}

export interface CategoryAttribute {
  attributeId: number;
  code: string;
  name: string;
  type: AttributeType;
  unit: string | null;
  options: string[];
  position: number;
  required: boolean;
  inheritedFrom: string | null;
}

export interface AttributeDto {
  id: number;
  code: string;
  name: string;
  type: AttributeType;
  unit: string | null;
  options: string[];
  filterable: boolean;
}

export type AttributeRequest = Omit<AttributeDto, 'id'>;

export interface BrandAdmin {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  website: string | null;
  featured: boolean;
  active: boolean;
  productCount: number;
}

export interface BannerAdmin {
  id: number;
  title: string;
  subtitle: string | null;
  image: string | null;
  linkUrl: string | null;
  linkLabel: string | null;
  position: number;
  active: boolean;
}

export interface ProductAdminRow {
  id: number;
  reference: string;
  name: string;
  slug: string;
  image: string | null;
  brand: string | null;
  category: string | null;
  price: number;
  active: boolean;
  featured: boolean;
  stock: number;
  variantCount: number;
  soldCount: number;
  stockStatus: 'OK' | 'LOW' | 'OUT';
}

export interface VariantAdmin {
  id: number;
  name: string;
  sku: string | null;
  image: string | null;
  price: number | null;
  position: number;
  active: boolean;
  stock: number;
}

export interface ProductAdminDetail {
  id: number;
  reference: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  brandId: number | null;
  categoryId: number;
  extraCategoryIds: number[];
  price: number;
  warrantyMonths: number;
  lowStockThreshold: number;
  featured: boolean;
  active: boolean;
  images: ImageDto[];
  descriptionImages: ImageDto[];
  variants: VariantAdmin[];
  attributes: { attributeId: number; value: string }[];
  soldCount: number;
  ordered: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VariantRequest {
  id: number | null;
  name: string;
  sku: string;
  price: number | null;
  active: boolean;
  initialStock: number | null;
}

export interface ProductRequest {
  reference: string;
  name: string;
  shortDescription: string;
  description: string;
  brandId: number | null;
  categoryId: number | null;
  extraCategoryIds: number[];
  price: number | null;
  warrantyMonths: number;
  lowStockThreshold: number;
  featured: boolean;
  active: boolean;
  variants: VariantRequest[];
  attributes: { attributeId: number; value: string }[];
}

export interface StockRow {
  variantId: number;
  productId: number;
  productName: string;
  reference: string;
  variantName: string;
  sku: string | null;
  image: string | null;
  quantity: number;
  threshold: number;
  status: 'OK' | 'LOW' | 'OUT';
  active: boolean;
}

export interface Movement {
  id: number;
  createdAt: string;
  type: StockMovementType;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string | null;
  productId: number;
  productName: string;
  variantName: string;
  sku: string | null;
  user: string | null;
  orderId: number | null;
  orderNumber: string | null;
}

export interface CustomerRow {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  active: boolean;
  emailVerified: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  orderCount: number;
  totalSpent: number;
}

export interface CustomerDetail {
  customer: CustomerRow;
  addresses: Address[];
  orders: OrderSummary[];
}

export interface ProductMini {
  id: number;
  name: string;
  reference: string;
  image: string | null;
  price: number;
}

export interface PromotionDto {
  id: number;
  name: string;
  description: string | null;
  type: DiscountType;
  value: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
  status: string;
  products: ProductMini[];
}

export interface CouponDto {
  id: number;
  code: string;
  description: string | null;
  type: DiscountType;
  value: number;
  minOrderAmount: number | null;
  maxDiscount: number | null;
  usageLimit: number | null;
  usageLimitPerUser: number | null;
  usedCount: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  status: string;
}

export interface ReviewAdmin {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  author: string;
  email: string;
  rating: number;
  title: string | null;
  comment: string | null;
  verifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}

export interface ZoneAdmin {
  id: number;
  name: string;
  fee: number;
  delayLabel: string | null;
  position: number;
  active: boolean;
}

export interface StaffDto {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatar: string | null;
  roleId: number;
  roleCode: string;
  roleName: string;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface PermissionDto {
  code: string;
  name: string;
  group: string;
}

export interface RoleDto {
  id: number;
  code: string;
  name: string;
  description: string | null;
  systemRole: boolean;
  permissions: string[];
  userCount: number;
}

export interface AuditDto {
  id: number;
  createdAt: string;
  userEmail: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: string | null;
  ip: string | null;
}

// ------------------------------------------------------------------ Pages du site
/** Contenu en texte simple : « ## Titre », « - élément de liste », ligne vide entre les paragraphes. */
export interface SitePage {
  slug: string;
  title: string;
  content: string;
  updatedAt: string;
}
