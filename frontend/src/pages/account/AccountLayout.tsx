import { Heart, LogOut, MapPin, Package, User } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useLogout } from '@/hooks/useLogout';
import { useAuth } from '@/store/auth';
import { cn } from '@/utils/cn';

const LIENS = [
  { to: '/compte', l: 'Mon profil', icon: User, end: true },
  { to: '/compte/commandes', l: 'Mes commandes', icon: Package },
  { to: '/compte/adresses', l: 'Mes adresses', icon: MapPin },
  { to: '/compte/favoris', l: 'Mes favoris', icon: Heart },
];

export default function AccountLayout() {
  const user = useAuth((s) => s.user);
  const deconnecter = useLogout();
  return (
    <div className="container-nu py-10">
      <h1 className="text-3xl font-bold">Bonjour {user?.firstName} 👋</h1>
      <p className="text-muted mt-1">Gérez votre compte, suivez vos commandes et vos livraisons.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[15rem_1fr]">
        <nav
          aria-label="Mon compte"
          className="deborde-nu flex scrollbar-none gap-2 overflow-x-auto lg:mx-0 lg:flex-col lg:px-0"
        >
          {LIENS.map(({ to, l, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-electric text-white' : 'hover:bg-soft',
                )
              }
            >
              <Icon className="size-4" /> {l}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => deconnecter()}
            className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-500/10"
          >
            <LogOut className="size-4" /> Se déconnecter
          </button>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
