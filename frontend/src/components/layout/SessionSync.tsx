import { useEffect, useRef } from 'react';
import { meApi } from '@/services/api';
import { renouvelerSession } from '@/services/http';
import { sessionPossible, useAuth } from '@/store/auth';
import { fusionnerPaniers, useCart, versRequete } from '@/store/cart';
import { useFavorites } from '@/store/favorites';
import { useSettings } from '@/store/settings';

/**
 * Tâches de fond liées à la session :
 * - restauration de la session au chargement (cookie HttpOnly) ;
 * - pour un client : chargement des favoris, fusion du panier local avec le panier enregistré,
 *   puis enregistrement automatique (différé) de chaque modification du panier.
 */
export function SessionSync() {
  const user = useAuth((s) => s.user);
  const client = user && !user.staff ? user.id : null;
  const pret = useRef<number | null>(null);

  useEffect(() => {
    void useSettings.getState().charger();
    const auth = useAuth.getState();
    if (sessionPossible()) {
      void renouvelerSession().finally(() => auth.setReady());
    } else {
      auth.setReady();
    }
  }, []);

  useEffect(() => {
    if (client === null) {
      pret.current = null;
      return;
    }
    let actif = true;
    void useFavorites.getState().charger();
    meApi
      .cart()
      .then(({ items: serveur }) => {
        if (!actif) return;
        const cart = useCart.getState();
        const fusion = fusionnerPaniers(versRequete(cart.items), serveur);
        const parId = new Map(cart.items.map((i) => [i.variantId, i]));
        // Les lignes venues du serveur sont complétées (nom, prix, image) par le prochain devis.
        cart.remplacer(
          fusion.map((i) => ({
            ...(parId.get(i.variantId) ?? { slug: '', name: '', variantName: '', image: null, price: 0 }),
            ...i,
            quantity: Math.min(i.quantity, cart.max),
          })),
        );
        pret.current = client;
        if (fusion.length !== serveur.length || fusion.some((f, k) => serveur[k]?.quantity !== f.quantity)) {
          void meApi.saveCart(versRequete(useCart.getState().items)).catch(() => undefined);
        }
      })
      .catch(() => {
        pret.current = client;
      });

    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const desabonner = useCart.subscribe((etat, avant) => {
      if (etat.items === avant.items || pret.current !== client) return;
      clearTimeout(minuteur);
      minuteur = setTimeout(() => {
        void meApi.saveCart(versRequete(useCart.getState().items)).catch(() => undefined);
      }, 800);
    });
    return () => {
      actif = false;
      clearTimeout(minuteur);
      desabonner();
    };
  }, [client]);

  return null;
}
