import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingCart,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Avatar } from '@/components/account/Avatar';
import { Marquee } from '@/components/home/Marquee';
import { IconeCategorie } from '@/components/ui/icons';
import { useBloquerDefilement } from '@/hooks/useBloquerDefilement';
import { useLogout } from '@/hooks/useLogout';
import { useAuth } from '@/store/auth';
import { nombreArticles, useCart } from '@/store/cart';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/store/theme';
import { cn } from '@/utils/cn';
import { PAGES_SITE } from '@/utils/sitePages';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      className="hover:bg-soft flex size-10 items-center justify-center rounded-xl"
      aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
    >
      {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

/** Partie « compte » du menu mobile : identité, liens du compte ou de l'administration, connexion. */
function CompteMobile({ fermer }: { fermer: () => void }) {
  const user = useAuth((s) => s.user);
  const deconnecter = useLogout();
  const { theme, toggle } = useTheme();
  const lien = 'hover:bg-soft flex items-center gap-3 rounded-xl px-3 py-3 font-medium';
  return (
    <div className="border-line border-b p-2">
      {user ? (
        <>
          <Link
            to={user.staff ? '/admin/profil' : '/compte'}
            onClick={fermer}
            className="bg-soft mb-1 flex items-center gap-3 rounded-xl p-3"
          >
            <Avatar user={user} className="size-11 text-sm" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">
                {user.firstName} {user.lastName}
              </span>
              <span className="text-muted block truncate text-xs">
                {user.staff ? user.roleName : user.email}
              </span>
            </span>
          </Link>
          {user.staff ? (
            <Link to="/admin" onClick={fermer} className={lien}>
              <LayoutDashboard className="text-primary size-5" /> Administration
            </Link>
          ) : (
            <>
              <Link to="/compte" onClick={fermer} className={lien}>
                <User className="text-primary size-5" /> Mon compte
              </Link>
              <Link to="/compte/commandes" onClick={fermer} className={lien}>
                <Package className="text-primary size-5" /> Mes commandes
              </Link>
              <Link to="/compte/favoris" onClick={fermer} className={lien}>
                <Heart className="text-primary size-5" /> Mes favoris
              </Link>
            </>
          )}
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2 p-1">
          <Link
            to="/connexion"
            onClick={fermer}
            className="bg-electric flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          >
            <User className="size-4" /> Se connecter
          </Link>
          <Link
            to="/inscription"
            onClick={fermer}
            className="border-line flex items-center justify-center rounded-xl border py-3 text-sm font-semibold"
          >
            Créer un compte
          </Link>
        </div>
      )}
      <button type="button" onClick={toggle} className={cn(lien, 'w-full text-left')}>
        {theme === 'dark' ? (
          <Sun className="text-primary size-5" />
        ) : (
          <Moon className="text-primary size-5" />
        )}
        {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
      </button>
      {user && (
        <button
          type="button"
          onClick={() => {
            fermer();
            void deconnecter();
          }}
          className={cn(lien, 'w-full text-left text-red-600')}
        >
          <LogOut className="size-5" /> Se déconnecter
        </button>
      )}
    </div>
  );
}

function MenuCompte() {
  const user = useAuth((s) => s.user);
  const deconnecter = useLogout();
  const [ouvert, setOuvert] = useState(false);
  const { pathname } = useLocation();
  // Fermeture du menu à chaque changement de page (ajustement d'état pendant le rendu).
  const [chemin, setChemin] = useState(pathname);
  if (chemin !== pathname) {
    setChemin(pathname);
    setOuvert(false);
  }

  if (!user) {
    return (
      <Link
        to="/connexion"
        className="hover:bg-soft flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium"
      >
        <User className="size-5" />
        <span className="hidden lg:inline">Se connecter</span>
      </Link>
    );
  }
  return (
    <div className="relative" onMouseLeave={() => setOuvert(false)}>
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        className="hover:bg-soft flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium"
        aria-expanded={ouvert}
        aria-haspopup="menu"
      >
        <Avatar user={user} className="size-7 text-xs" />
        <span className="hidden max-w-28 truncate lg:inline">{user.firstName}</span>
      </button>
      {ouvert && (
        <div role="menu" className="card shadow-card absolute top-full right-0 z-50 w-56 p-1.5">
          {user.staff ? (
            <Link
              role="menuitem"
              to="/admin"
              className="hover:bg-soft flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
            >
              <LayoutDashboard className="size-4" /> Administration
            </Link>
          ) : (
            <>
              <Link
                role="menuitem"
                to="/compte"
                className="hover:bg-soft flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
              >
                <User className="size-4" /> Mon compte
              </Link>
              <Link
                role="menuitem"
                to="/compte/commandes"
                className="hover:bg-soft flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
              >
                <Package className="size-4" /> Mes commandes
              </Link>
              <Link
                role="menuitem"
                to="/compte/favoris"
                className="hover:bg-soft flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
              >
                <Heart className="size-4" /> Mes favoris
              </Link>
            </>
          )}
          <button
            role="menuitem"
            type="button"
            onClick={() => deconnecter()}
            className="hover:bg-soft flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600"
          >
            <LogOut className="size-4" /> Se déconnecter
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const items = useCart((s) => s.items);
  const ouvrirPanier = useCart((s) => s.ouvrir);
  const { arbre, charger } = useCategories();
  const annonce = useSettings((s) => s.settings?.announcement);
  const user = useAuth((s) => s.user);
  const [mobile, setMobile] = useState(false);
  const [survol, setSurvol] = useState<number | null>(null);
  const [deplie, setDeplie] = useState<number | null>(null);
  useBloquerDefilement(mobile);
  const location = useLocation();
  const n = nombreArticles(items);

  useEffect(() => {
    void charger();
  }, [charger]);
  const page = location.pathname + location.search;
  const [pageVue, setPageVue] = useState(page);
  if (pageVue !== page) {
    setPageVue(page);
    setMobile(false);
    setSurvol(null);
  }

  return (
    <header className="bg-card/90 border-line sticky top-0 z-40 border-b backdrop-blur-xl">
      {annonce && (
        <div className="bg-ink text-white">
          <p className="sr-only">{annonce}</p>
          <Marquee className="py-2 [&_.animate-marquee]:[animation-duration:60s]">
            {[0, 1].map((k) => (
              <span
                key={k}
                aria-hidden
                className="flex items-center text-xs font-medium tracking-wide whitespace-nowrap"
              >
                <span className="px-6">{annonce}</span>
                <span className="bg-jaune size-1.5 rounded-full" />
              </span>
            ))}
          </Marquee>
        </div>
      )}
      <div className="container-nu flex h-18 items-center gap-3 sm:gap-6">
        <button
          type="button"
          className="hover:bg-soft -ml-2 rounded-xl p-2 lg:hidden"
          onClick={() => setMobile(true)}
          aria-label="Ouvrir le menu"
        >
          <Menu className="size-6" />
        </button>
        <Link to="/" aria-label="NUALI ELECTRONIQUE, accueil" className="shrink-0">
          <Logo />
        </Link>
        <SearchBox className="hidden max-w-2xl flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          {user && !user.staff && (
            <Link
              to="/compte/favoris"
              className="hover:bg-soft hidden size-10 items-center justify-center rounded-xl sm:flex"
              aria-label="Mes favoris"
            >
              <Heart className="size-5" />
            </Link>
          )}
          <MenuCompte />
          <button
            type="button"
            onClick={ouvrirPanier}
            className="bg-electric hover:bg-electric-dark relative flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-white"
            aria-label={`Panier, ${n} article${n > 1 ? 's' : ''}`}
          >
            <ShoppingCart className="size-5" />
            <span className="hidden sm:inline">Panier</span>
            {n > 0 && (
              <span className="bg-cyan text-ink absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full px-1 text-[0.7rem] font-bold">
                {n}
              </span>
            )}
          </button>
        </div>
      </div>
      <div className="container-nu pb-3 md:hidden">
        <SearchBox />
      </div>

      {/* Navigation par catégories (bureau) avec méga-menu des sous-catégories. */}
      <nav
        aria-label="Catégories"
        className="border-line hidden border-t lg:block"
        onMouseLeave={() => setSurvol(null)}
      >
        <ul className="container-nu flex [scrollbar-width:none] items-center gap-0.5 overflow-x-auto xl:gap-1">
          <li className="shrink-0">
            <NavLink
              to="/catalogue"
              end
              className={({ isActive }) =>
                cn(
                  'flex h-11 shrink-0 items-center px-2.5 text-sm font-medium whitespace-nowrap transition-colors xl:px-3',
                  isActive ? 'text-primary-ink' : 'hover:text-primary-ink',
                )
              }
            >
              Tous les produits
            </NavLink>
          </li>
          {arbre.map((c) => (
            <li key={c.id} className="shrink-0" onMouseEnter={() => setSurvol(c.id)}>
              <NavLink
                to={`/categorie/${c.slug}`}
                className={({ isActive }) =>
                  cn(
                    'flex h-11 items-center gap-1.5 px-2.5 text-sm font-medium whitespace-nowrap transition-colors xl:px-3',
                    isActive || survol === c.id ? 'text-primary-ink' : 'hover:text-primary-ink',
                  )
                }
                aria-expanded={c.children.length > 0 ? survol === c.id : undefined}
                onFocus={() => setSurvol(c.id)}
              >
                <IconeCategorie nom={c.icon} className="hidden size-4 xl:block" />
                {c.name}
                {c.children.length > 0 && <ChevronDown className="size-3.5 opacity-60" aria-hidden />}
              </NavLink>
            </li>
          ))}
          <li className="ml-auto shrink-0">
            <Link
              to="/promotions"
              className="flex h-11 items-center px-2.5 text-sm font-semibold whitespace-nowrap text-red-600 xl:px-3 dark:text-red-400"
            >
              Promotions
            </Link>
          </li>
        </ul>
        <AnimatePresence>
          {survol !== null && (arbre.find((c) => c.id === survol)?.children.length ?? 0) > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="bg-card border-line shadow-card absolute inset-x-0 top-full border-b"
            >
              {(() => {
                const c = arbre.find((x) => x.id === survol)!;
                return (
                  <div className="container-nu grid grid-cols-4 gap-2 py-6">
                    {c.children.map((s) => (
                      <Link
                        key={s.id}
                        to={`/categorie/${s.slug}`}
                        className="hover:bg-soft group flex items-center gap-3 rounded-xl p-3"
                      >
                        <span className="bg-soft group-hover:bg-electric flex size-10 items-center justify-center rounded-lg transition-colors group-hover:text-white">
                          <IconeCategorie nom={s.icon} className="size-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{s.name}</span>
                          <span className="text-muted text-xs">
                            {s.productCount} produit{s.productCount > 1 ? 's' : ''}
                          </span>
                        </span>
                      </Link>
                    ))}
                    <Link
                      to={`/categorie/${c.slug}`}
                      className="text-primary-ink flex items-center gap-1 p-3 text-sm font-semibold hover:underline"
                    >
                      Tout voir : {c.name} <ChevronRight className="size-4" />
                    </Link>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Menu mobile, rendu dans <body> : le backdrop-blur du header créerait sinon un bloc conteneur
          pour position: fixed et limiterait le panneau à la hauteur du header. */}
      {createPortal(
        <AnimatePresence>
          {mobile && (
            <motion.div
              className="fixed inset-0 z-50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="absolute inset-0 bg-black/50" onClick={() => setMobile(false)} aria-hidden />
              <motion.nav
                aria-label="Menu principal"
                className="bg-card absolute top-0 left-0 flex h-dvh w-[86%] max-w-sm flex-col overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              >
                <div className="bande-guinee h-1 shrink-0" aria-hidden />
                <div className="border-line flex shrink-0 items-center justify-between border-b p-4">
                  <Logo />
                  <button
                    type="button"
                    onClick={() => setMobile(false)}
                    className="hover:bg-soft rounded-xl p-2"
                    aria-label="Fermer le menu"
                  >
                    <X className="size-5" />
                  </button>
                </div>
                <CompteMobile fermer={() => setMobile(false)} />
                <ul className="p-2">
                  <li className="text-muted px-3 pt-2 pb-1 text-xs font-semibold tracking-wider uppercase">
                    Catalogue
                  </li>
                  <li>
                    <Link to="/catalogue" className="hover:bg-soft block rounded-xl px-3 py-3 font-medium">
                      Tous les produits
                    </Link>
                  </li>
                  {arbre.map((c) => (
                    <li key={c.id}>
                      <div className="flex items-center">
                        <Link
                          to={`/categorie/${c.slug}`}
                          className="hover:bg-soft flex flex-1 items-center gap-3 rounded-xl px-3 py-3 font-medium"
                        >
                          <IconeCategorie nom={c.icon} className="text-primary size-5" />
                          {c.name}
                        </Link>
                        {c.children.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setDeplie(deplie === c.id ? null : c.id)}
                            className="hover:bg-soft rounded-xl p-3"
                            aria-expanded={deplie === c.id}
                            aria-label={`Sous-catégories de ${c.name}`}
                          >
                            <ChevronDown
                              className={cn('size-4 transition-transform', deplie === c.id && 'rotate-180')}
                            />
                          </button>
                        )}
                      </div>
                      {deplie === c.id && (
                        <ul className="border-line mb-2 ml-6 border-l pl-2">
                          {c.children.map((s) => (
                            <li key={s.id}>
                              <Link
                                to={`/categorie/${s.slug}`}
                                className="text-muted hover:text-fg block rounded-lg px-3 py-2 text-sm"
                              >
                                {s.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/promotions"
                      className="hover:bg-soft block rounded-xl px-3 py-3 font-semibold text-red-600"
                    >
                      Promotions
                    </Link>
                  </li>
                  <li>
                    <Link to="/suivi" className="hover:bg-soft block rounded-xl px-3 py-3 font-medium">
                      Suivre une commande
                    </Link>
                  </li>
                </ul>
                <ul className="border-line border-t p-2">
                  <li className="text-muted px-3 pt-2 pb-1 text-xs font-semibold tracking-wider uppercase">
                    Informations
                  </li>
                  {PAGES_SITE.map((p) => (
                    <li key={p.slug}>
                      <Link
                        to={`/${p.slug}`}
                        className="text-muted hover:bg-soft hover:text-fg block rounded-xl px-3 py-2.5 text-sm"
                      >
                        {p.lien}
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </header>
  );
}
