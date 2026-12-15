import { toast } from 'sonner';
import { useCart } from '@/store/cart';
import type { CartEntry } from '@/store/cart';

/** Ajout au panier avec retour visuel ; signale le plafond par article. */
export function useAddToCart() {
  const ajouter = useCart((s) => s.ajouter);
  const ouvrir = useCart((s) => s.ouvrir);
  return (item: CartEntry, ouvrirPanier = true) => {
    const ajoute = ajouter(item);
    if (ajoute <= 0) {
      toast.warning('Quantité maximale atteinte pour cet article.');
      return;
    }
    toast.success(`${item.name} ajouté au panier`);
    if (ouvrirPanier) ouvrir();
  };
}
