import {
  BadgePercent,
  Boxes,
  ExternalLink,
  FileText,
  FolderTree,
  Image,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  ScrollText,
  Settings,
  ShoppingBag,
  Sun,
  Tag,
  Truck,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Avatar } from '@/components/account/Avatar';
import { Logo } from '@/components/layout/Logo';
import { useBloquerDefilement } from '@/hooks/useBloquerDefilement';
import { useLogout } from '@/hooks/useLogout';
import { aPermission, SUPER_ADMIN } from '@/routes/permissions';
import { useAuth } from '@/store/auth';
import { useTheme } from '@/store/theme';
import { cn } from '@/utils/cn';

interface Lien {
  to: string;
  l: string;
  icon: LucideIcon;
  perm: string[];
  /** Rôle exigé (en plus des permissions), ex. pages réservées au super administrateur. */
  role?: string;
  end?: boolean;
}

const GROUPES: { titre: string; liens: Lien[] }[] = [
  {
    titre: '',
    liens: [
      { to: '/admin', l: 'Tableau de bord', icon: LayoutDashboard, perm: ['DASHBOARD_VIEW'], end: true },
    ],
  },
  {
    titre: 'Ventes',
    liens: [
      { to: '/admin/commandes', l: 'Commandes', icon: ShoppingBag, perm: ['ORDER_MANAGE'] },
      { to: '/admin/clients', l: 'Clients', icon: Users, perm: ['CUSTOMER_VIEW', 'CUSTOMER_MANAGE'] },
      { to: '/admin/promotions', l: 'Promotions et codes', icon: BadgePercent, perm: ['PROMOTION_MANAGE'] },
      { to: '/admin/avis', l: 'Avis clients', icon: MessageSquare, perm: ['REVIEW_MANAGE'] },
    ],
  },
  {
    titre: 'Catalogue',
    liens: [
      { to: '/admin/produits', l: 'Produits', icon: Package, perm: ['PRODUCT_MANAGE'] },
      { to: '/admin/stocks', l: 'Stocks', icon: Boxes, perm: ['STOCK_MANAGE'] },
      { to: '/admin/categories', l: 'Catégories', icon: FolderTree, perm: ['CATALOG_MANAGE'] },
      { to: '/admin/caracteristiques', l: 'Caractéristiques', icon: ListChecks, perm: ['CATALOG_MANAGE'] },
      { to: '/admin/marques', l: 'Marques', icon: Tag, perm: ['CATALOG_MANAGE'] },
      { to: '/admin/bannieres', l: 'Bannières', icon: Image, perm: ['CATALOG_MANAGE'] },
    ],
  },
  {
    titre: 'Configuration',
    liens: [
      { to: '/admin/livraison', l: 'Livraison', icon: Truck, perm: ['SETTINGS_MANAGE'] },
      { to: '/admin/parametres', l: 'Paramètres', icon: Settings, perm: ['SETTINGS_MANAGE'] },
      { to: '/admin/pages', l: 'Pages du site', icon: FileText, perm: [], role: SUPER_ADMIN },
      { to: '/admin/personnel', l: 'Personnel et rôles', icon: UserCog, perm: ['STAFF_MANAGE'] },
      { to: '/admin/journal', l: "Journal d'audit", icon: ScrollText, perm: ['AUDIT_VIEW'] },
    ],
  },
];

export default function AdminLayout() {
  const user = useAuth((s) => s.user);
  const { theme, toggle } = useTheme();
  const deconnecter = useLogout();
  const [ouvert, setOuvert] = useState(false);
  const { pathname } = useLocation();
  const [chemin, setChemin] = useState(pathname);
  if (chemin !== pathname) {
    setChemin(pathname);
    setOuvert(false);
  }

  useBloquerDefilement(ouvert);

  const groupes = GROUPES.map((g) => ({
    ...g,
    liens: g.liens.filter(
      (l) => aPermission(user?.permissions, ...l.perm) && (!l.role || user?.role === l.role),
    ),
  })).filter((g) => g.liens.length > 0);

  const menu = (
    <nav
      aria-label="Administration"
      className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3"
    >
      {groupes.map((g) => (
        <div key={g.titre || 'principal'}>
          {g.titre && (
            <p className="mb-1.5 px-3 text-[0.68rem] font-semibold tracking-widest text-white/40 uppercase">
              {g.titre}
            </p>
          )}
          <ul className="space-y-0.5">
            {g.liens.map(({ to, l, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                      isActive ? 'bg-electric text-white' : 'text-white/70 hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  <Icon className="size-4.5" /> {l}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  const pied = (
    <div className="shrink-0 space-y-1 border-t border-white/10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <Link to="/admin/profil" className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-white/5">
        <Avatar user={user} className="size-8 text-xs" />
        <span className="min-w-0 text-sm">
          <span className="block truncate text-white">
            {user?.firstName} {user?.lastName}
          </span>
          <span className="block truncate text-xs text-white/50">{user?.roleName}</span>
        </span>
      </Link>
      <div className="flex gap-1">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-xs text-white/60 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="size-3.5" /> Boutique
        </a>
        <button
          type="button"
          onClick={toggle}
          className="rounded-xl p-2 text-white/60 hover:bg-white/5 hover:text-white"
          aria-label="Changer de thème"
        >
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
        <button
          type="button"
          onClick={() => deconnecter('/connexion')}
          className="rounded-xl p-2 text-white/60 hover:bg-red-500/20 hover:text-red-300"
          aria-label="Se déconnecter"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="bg-ink fixed inset-y-0 left-0 z-40 hidden h-dvh w-64 flex-col lg:flex">
        <div className="bande-guinee h-1 shrink-0" aria-hidden />
        <div className="p-5">
          <Logo clair />
        </div>
        {menu}
        {pied}
      </aside>
      <header className="bg-ink sticky top-0 z-30 flex items-center gap-3 border-b-4 border-transparent px-4 py-3 [border-image:linear-gradient(90deg,#ce1126_33.3%,#fcd116_33.3%_66.6%,#009460_66.6%)_1] lg:hidden">
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="rounded-lg p-1.5 text-white"
          aria-label="Ouvrir le menu"
        >
          <Menu className="size-6" />
        </button>
        <Logo clair />
      </header>
      {ouvert && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOuvert(false)} aria-hidden />
          {/* h-dvh : hauteur réellement visible sur mobile (barre d'adresse comprise) ; le menu défile à l'intérieur. */}
          <aside className="bg-ink absolute top-0 left-0 flex h-dvh w-[86%] max-w-xs flex-col">
            <div className="bande-guinee h-1 shrink-0" aria-hidden />
            <div className="flex shrink-0 items-center justify-between p-5">
              <Logo clair />
              <button
                type="button"
                onClick={() => setOuvert(false)}
                className="text-white"
                aria-label="Fermer le menu"
              >
                <X className="size-5" />
              </button>
            </div>
            {menu}
            {pied}
          </aside>
        </div>
      )}
      <main className="mx-auto max-w-[96rem] p-5 sm:p-8 md:p-10 lg:p-8 xl:p-10">
        <Outlet />
      </main>
    </div>
  );
}
