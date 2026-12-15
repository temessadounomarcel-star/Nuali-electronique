import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { ProductImage } from '@/components/ui/media';
import { useCartQuote } from '@/hooks/useCartQuote';
import { useCart } from '@/store/cart';
import { prix } from '@/utils/format';
import { QuantityStepper } from './QuantityStepper';

/** Panier latéral : aperçu immédiat, montants recalculés par le serveur. */
export function CartDrawer() {
  const { items, drawerOpen, fermer, setQuantite, retirer, max } = useCart();
  const { quote, loading } = useCartQuote(null, null, drawerOpen);
  const location = useLocation();
  // Corps entre accolades : fermer() renvoie une Promise (middleware persist), qui ne doit pas servir de nettoyage.
  useEffect(() => {
    fermer();
  }, [location.pathname, fermer]);
  useEffect(() => {
    if (!drawerOpen) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [drawerOpen, fermer]);

  const parId = new Map(quote?.lines.map((l) => [l.variantId, l]));
  const reste = quote?.freeShippingThreshold
    ? quote.freeShippingThreshold - (quote.subtotal - quote.discount)
    : null;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          className="fixed inset-0 z-[90]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={fermer} aria-hidden />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Panier"
            className="bg-card absolute inset-y-0 right-0 flex w-full max-w-md flex-col shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <header className="border-line flex items-center justify-between border-b px-5 py-4">
              <h2 className="text-lg font-semibold">Votre panier</h2>
              <button
                type="button"
                onClick={fermer}
                className="hover:bg-soft rounded-xl p-2"
                aria-label="Fermer le panier"
              >
                <X className="size-5" />
              </button>
            </header>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <ShoppingBag className="text-primary size-14" aria-hidden />
                <p className="text-muted">Votre panier est vide.</p>
                <ButtonLink to="/catalogue" onClick={fermer}>
                  Découvrir nos produits
                </ButtonLink>
              </div>
            ) : (
              <>
                {reste !== null && reste > 0 && (
                  <p className="bg-electric/10 text-primary-ink flex items-center gap-2 px-5 py-2.5 text-xs font-medium">
                    <Truck className="size-4" aria-hidden /> Plus que {prix(reste)} pour la livraison offerte
                  </p>
                )}
                <ul className="flex-1 divide-y divide-[var(--nu-line)] overflow-y-auto px-5">
                  {items.map((i) => {
                    const l = parId.get(i.variantId);
                    return (
                      <li key={i.variantId} className="flex gap-3 py-4">
                        <Link to={`/produit/${i.slug}`} className="block size-20 shrink-0">
                          <ProductImage
                            src={i.image}
                            alt={i.name}
                            icon={null}
                            className="size-20 rounded-xl"
                            imgClassName="p-1.5"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/produit/${i.slug}`}
                            className="hover:text-primary-ink line-clamp-2 text-sm font-medium"
                          >
                            {i.name || 'Article'}
                          </Link>
                          {i.variantName && i.variantName !== 'Standard' && (
                            <p className="text-muted text-xs">{i.variantName}</p>
                          )}
                          {l && !l.available && (
                            <p className="text-xs text-red-600">{l.message ?? 'Indisponible'}</p>
                          )}
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <QuantityStepper
                              value={i.quantity}
                              onChange={(q) => setQuantite(i.variantId, q)}
                              max={Math.min(max, l?.maxQuantity ?? max)}
                            />
                            <span className="text-sm font-semibold">
                              {prix(l ? l.lineTotal : i.price * i.quantity)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => retirer(i.variantId)}
                          className="text-muted self-start rounded-lg p-1.5 hover:text-red-600"
                          aria-label={`Retirer ${i.name} du panier`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <footer className="border-line space-y-3 border-t p-5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Sous-total</span>
                    <span className="font-semibold">
                      {loading && !quote ? '…' : prix(quote ? quote.subtotal - quote.discount : null)}
                    </span>
                  </div>
                  <p className="text-muted text-xs">
                    Frais de livraison et codes promo calculés à l'étape suivante.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <ButtonLink to="/panier" variant="outline" onClick={fermer}>
                      Voir le panier
                    </ButtonLink>
                    <ButtonLink to="/commande" onClick={fermer}>
                      Commander
                    </ButtonLink>
                  </div>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
