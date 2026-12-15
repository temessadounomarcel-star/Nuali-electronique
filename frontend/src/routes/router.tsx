import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { Spinner } from '@/components/ui/feedback';
import { PublicLayout } from '@/layouts/PublicLayout';
import { RequireCustomer, RequirePermission, RequireStaff, RequireSuperAdmin } from '@/routes/guards';
import { PAGES_SITE } from '@/utils/sitePages';

/** Pages chargées à la demande (une archive JavaScript par page). */
const page = (charger: () => Promise<{ default: ComponentType }>) => {
  const P = lazy(charger);
  return <P />;
};
const avec = <P extends object>(charger: () => Promise<{ default: ComponentType<P> }>, props: P) => {
  const C = lazy(charger) as unknown as ComponentType<P>;
  return <C {...props} />;
};
const attente = (enfant: ReactNode) => (
  <Suspense fallback={<Spinner className="min-h-[50vh]" />}>{enfant}</Suspense>
);
const garde = (permissions: string[], enfant: ReactNode) => (
  <RequirePermission any={permissions}>{enfant}</RequirePermission>
);

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      {
        element: attente(<Outlet />),
        children: [
          { index: true, element: page(() => import('@/pages/public/HomePage')) },
          { path: 'catalogue', element: page(() => import('@/pages/public/CatalogPage')) },
          { path: 'categorie/:slug', element: page(() => import('@/pages/public/CatalogPage')) },
          {
            path: 'promotions',
            element: avec(() => import('@/pages/public/CatalogPage'), { mode: 'promo' }),
          },
          { path: 'marques', element: page(() => import('@/pages/public/BrandsPage')) },
          { path: 'produit/:slug', element: page(() => import('@/pages/public/ProductPage')) },
          { path: 'panier', element: page(() => import('@/pages/public/CartPage')) },
          { path: 'commande', element: page(() => import('@/pages/public/CheckoutPage')) },
          { path: 'commande/confirmation', element: page(() => import('@/pages/public/ConfirmationPage')) },
          { path: 'suivi', element: page(() => import('@/pages/public/TrackingPage')) },
          { path: 'suivi/:code', element: page(() => import('@/pages/public/TrackingPage')) },
          ...PAGES_SITE.map(({ slug }) => ({
            path: slug,
            element: avec(() => import('@/pages/public/SitePage'), { slug }),
          })),
          { path: 'connexion', element: page(() => import('@/pages/auth/LoginPage')) },
          { path: 'inscription', element: page(() => import('@/pages/auth/RegisterPage')) },
          { path: 'verifier-email', element: page(() => import('@/pages/auth/VerifyEmailPage')) },
          { path: 'mot-de-passe-oublie', element: page(() => import('@/pages/auth/ForgotPasswordPage')) },
          {
            path: 'reinitialiser-mot-de-passe',
            element: page(() => import('@/pages/auth/ResetPasswordPage')),
          },
          {
            path: 'compte',
            element: <RequireCustomer>{page(() => import('@/pages/account/AccountLayout'))}</RequireCustomer>,
            children: [
              { index: true, element: page(() => import('@/pages/account/ProfilePage')) },
              { path: 'commandes', element: page(() => import('@/pages/account/OrdersPage')) },
              { path: 'commandes/:id', element: page(() => import('@/pages/account/OrderPage')) },
              { path: 'adresses', element: page(() => import('@/pages/account/AddressesPage')) },
              { path: 'favoris', element: page(() => import('@/pages/account/FavoritesPage')) },
            ],
          },
          { path: '*', element: page(() => import('@/pages/NotFoundPage')) },
        ],
      },
    ],
  },
  { path: 'admin/connexion', element: <Navigate to="/connexion" replace /> },
  {
    path: 'admin/mot-de-passe-oublie',
    element: attente(avec(() => import('@/pages/auth/ForgotPasswordPage'), { staff: true })),
  },
  {
    path: 'admin/reinitialiser-mot-de-passe',
    element: attente(avec(() => import('@/pages/auth/ResetPasswordPage'), { staff: true })),
  },
  {
    path: 'admin',
    element: <RequireStaff>{attente(page(() => import('@/layouts/AdminLayout')))}</RequireStaff>,
    children: [
      {
        element: attente(<Outlet />),
        children: [
          {
            index: true,
            element: garde(
              ['DASHBOARD_VIEW'],
              page(() => import('@/pages/admin/DashboardPage')),
            ),
          },
          {
            path: 'produits',
            element: garde(
              ['PRODUCT_MANAGE'],
              page(() => import('@/pages/admin/ProductsPage')),
            ),
          },
          {
            path: 'produits/nouveau',
            element: garde(
              ['PRODUCT_MANAGE'],
              page(() => import('@/pages/admin/ProductEditPage')),
            ),
          },
          {
            path: 'produits/:id',
            element: garde(
              ['PRODUCT_MANAGE'],
              page(() => import('@/pages/admin/ProductEditPage')),
            ),
          },
          {
            path: 'categories',
            element: garde(
              ['CATALOG_MANAGE'],
              page(() => import('@/pages/admin/CategoriesPage')),
            ),
          },
          {
            path: 'caracteristiques',
            element: garde(
              ['CATALOG_MANAGE'],
              page(() => import('@/pages/admin/AttributesPage')),
            ),
          },
          {
            path: 'marques',
            element: garde(
              ['CATALOG_MANAGE'],
              page(() => import('@/pages/admin/BrandsPage')),
            ),
          },
          {
            path: 'bannieres',
            element: garde(
              ['CATALOG_MANAGE'],
              page(() => import('@/pages/admin/BannersPage')),
            ),
          },
          {
            path: 'stocks',
            element: garde(
              ['STOCK_MANAGE'],
              page(() => import('@/pages/admin/StockPage')),
            ),
          },
          {
            path: 'commandes',
            element: garde(
              ['ORDER_MANAGE'],
              page(() => import('@/pages/admin/OrdersPage')),
            ),
          },
          {
            path: 'commandes/:id',
            element: garde(
              ['ORDER_MANAGE'],
              page(() => import('@/pages/admin/OrderPage')),
            ),
          },
          {
            path: 'clients',
            element: garde(
              ['CUSTOMER_VIEW', 'CUSTOMER_MANAGE'],
              page(() => import('@/pages/admin/CustomersPage')),
            ),
          },
          {
            path: 'promotions',
            element: garde(
              ['PROMOTION_MANAGE'],
              page(() => import('@/pages/admin/PromotionsPage')),
            ),
          },
          {
            path: 'avis',
            element: garde(
              ['REVIEW_MANAGE'],
              page(() => import('@/pages/admin/ReviewsPage')),
            ),
          },
          {
            path: 'livraison',
            element: garde(
              ['SETTINGS_MANAGE'],
              page(() => import('@/pages/admin/DeliveryPage')),
            ),
          },
          {
            path: 'parametres',
            element: garde(
              ['SETTINGS_MANAGE'],
              page(() => import('@/pages/admin/SettingsPage')),
            ),
          },
          {
            path: 'pages',
            element: (
              <RequireSuperAdmin>{page(() => import('@/pages/admin/SitePagesPage'))}</RequireSuperAdmin>
            ),
          },
          {
            path: 'personnel',
            element: garde(
              ['STAFF_MANAGE'],
              page(() => import('@/pages/admin/StaffPage')),
            ),
          },
          {
            path: 'journal',
            element: garde(
              ['AUDIT_VIEW'],
              page(() => import('@/pages/admin/AuditPage')),
            ),
          },
          { path: 'profil', element: page(() => import('@/pages/account/ProfilePage')) },
          { path: '*', element: page(() => import('@/pages/NotFoundPage')) },
        ],
      },
    ],
  },
]);
