import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { EmptyState, Spinner } from '@/components/ui/feedback';
import { useAuth } from '@/store/auth';
import { SUPER_ADMIN, usePermission } from './permissions';

/**
 * Protections d'affichage côté navigateur. La vraie protection est faite par le backend :
 * chaque route /api/me exige un client, chaque route /api/admin une permission précise.
 */
export function RequireCustomer({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  const location = useLocation();
  if (!ready) return <Spinner className="min-h-[50vh]" label="Vérification de la session…" />;
  if (!user || user.staff)
    return <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

export function RequireStaff({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  const location = useLocation();
  if (!ready) return <Spinner className="min-h-dvh" label="Vérification de la session…" />;
  if (!user || !user.staff)
    return <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

const refus = (
  <EmptyState
    icon={<ShieldAlert className="size-12" />}
    titre="Accès non autorisé"
    texte="Votre rôle ne donne pas accès à cette section. Contactez un super administrateur si nécessaire."
  />
);

export function RequirePermission({ any, children }: { any: string[]; children: ReactNode }) {
  const ok = usePermission(...any);
  return ok ? <>{children}</> : refus;
}

/** Section réservée au rôle Super administrateur (pages du site). */
export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const ok = useAuth((s) => s.user?.role === SUPER_ADMIN);
  return ok ? <>{children}</> : refus;
}
