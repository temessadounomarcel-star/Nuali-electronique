import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { authApi } from '@/services/api';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useFavorites } from '@/store/favorites';

/** Déconnexion : révoque le cookie de session côté serveur, puis efface les données locales du compte. */
export function useLogout() {
  const navigate = useNavigate();
  return async (vers = '/') => {
    const etaitClient = useAuth.getState().user?.staff === false;
    try {
      await authApi.logout();
    } catch {
      /* la session locale est effacée quoi qu'il arrive */
    }
    useAuth.getState().clear();
    useFavorites.getState().vider();
    // Le panier d'un client est enregistré sur son compte : on ne le laisse pas sur un appareil partagé.
    if (etaitClient) useCart.getState().vider();
    toast.success('Vous êtes déconnecté.');
    navigate(vers);
  };
}
