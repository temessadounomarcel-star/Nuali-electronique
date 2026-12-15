import { useAuth } from '@/store/auth';

/** Code du rôle Super administrateur (seul autorisé à modifier les pages du site). */
export const SUPER_ADMIN = 'SUPER_ADMIN';

/** Vrai si l'utilisateur possède au moins une des permissions (affichage seulement : le serveur vérifie toujours). */
export function aPermission(permissions: string[] | undefined, ...requises: string[]) {
  return requises.length === 0 || requises.some((p) => permissions?.includes(p));
}

export function usePermission(...requises: string[]) {
  const permissions = useAuth((s) => s.user?.permissions);
  return aPermission(permissions, ...requises);
}
