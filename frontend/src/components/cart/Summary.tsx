import { Truck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { CartQuote } from '@/types/api';
import { prix } from '@/utils/format';

/** Récapitulatif des montants calculés par le serveur. */
export function Summary({
  quote,
  livraisonConnue,
  children,
}: {
  quote: CartQuote | null;
  livraisonConnue: boolean;
  children?: ReactNode;
}) {
  const ligne = 'flex justify-between gap-4 text-sm';
  const reste = quote?.freeShippingThreshold
    ? quote.freeShippingThreshold - (quote.subtotal - quote.discount)
    : null;
  return (
    <div className="card space-y-3 p-5">
      <h2 className="text-lg font-semibold">Récapitulatif</h2>
      <div className={ligne}>
        <span className="text-muted">
          Sous-total ({quote?.itemCount ?? 0} article{(quote?.itemCount ?? 0) > 1 ? 's' : ''})
        </span>
        <span>{prix(quote?.subtotal)}</span>
      </div>
      {quote && quote.discount > 0 && (
        <div className={`${ligne} text-emerald-600`}>
          <span>Remise {quote.coupon?.code ? `(${quote.coupon.code})` : ''}</span>
          <span>-{prix(quote.discount)}</span>
        </div>
      )}
      <div className={ligne}>
        <span className="text-muted">Livraison</span>
        <span>
          {!livraisonConnue ? (
            'Choisie à la commande'
          ) : quote?.freeShipping ? (
            <span className="text-emerald-600">Offerte</span>
          ) : (
            prix(quote?.shippingFee)
          )}
        </span>
      </div>
      {reste !== null && reste > 0 && (
        <p className="bg-electric/10 text-primary-ink flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
          <Truck className="size-4 shrink-0" /> Plus que {prix(reste)} pour profiter de la livraison offerte.
        </p>
      )}
      <div className="border-line flex justify-between border-t pt-3 text-lg font-bold">
        <span>Total</span>
        <span>{prix(quote?.total)}</span>
      </div>
      <p className="text-muted text-xs">TVA incluse. Paiement en espèces à la livraison.</p>
      {children}
    </div>
  );
}
