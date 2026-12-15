import { useEffect, useState } from 'react';
import { shopApi } from '@/services/api';
import { useCart, versRequete } from '@/store/cart';
import type { CartQuote } from '@/types/api';
import { useDebounce } from './useDebounce';

/**
 * Devis du panier calculé par le serveur (prix promotionnels, stock, code promo, livraison, total).
 * Les quantités plafonnées par le serveur sont reportées dans le panier local.
 */
export function useCartQuote(zoneId?: number | null, couponCode?: string | null, actif = true) {
  const items = useCart((s) => s.items);
  const synchroniser = useCart((s) => s.synchroniser);
  const vide = items.length === 0;
  const cle = useDebounce(`${JSON.stringify(versRequete(items))}|${zoneId ?? ''}|${couponCode ?? ''}`, 300);
  const [etat, setEtat] = useState<{ quote: CartQuote | null; error?: unknown; cle?: string }>({
    quote: null,
  });

  useEffect(() => {
    if (!actif) return;
    const courants = useCart.getState().items;
    if (courants.length === 0) return;
    let valide = true;
    shopApi
      .quote(versRequete(courants), zoneId, couponCode)
      .then((quote) => {
        if (!valide) return;
        setEtat({ quote, cle });
        synchroniser(quote.lines);
      })
      .catch((error: unknown) => valide && setEtat((e) => ({ quote: e.quote, error, cle })));
    return () => {
      valide = false;
    };
  }, [cle, actif, zoneId, couponCode, synchroniser]);

  if (vide) return { quote: null, loading: false, error: undefined };
  const loading = actif && etat.cle !== cle;
  return { quote: etat.quote, loading, error: loading ? undefined : etat.error };
}
