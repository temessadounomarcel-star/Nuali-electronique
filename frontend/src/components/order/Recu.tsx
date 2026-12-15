import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '@/store/settings';
import type { OrderDetail } from '@/types/api';
import { dateHeure, libellePaiement, prix } from '@/utils/format';

/** Zone imprimable d'une page A5 (148 × 210 mm) moins les marges de 7 mm, en pixels CSS (96 px/pouce). */
const MM = 96 / 25.4;
const LARGEUR = (148 - 14) * MM;
const HAUTEUR = (210 - 14) * MM;

/** Reçu de commande compact, pensé pour tenir sur une seule page A5. */
function RecuA5({ o }: { o: OrderDetail }) {
  const s = useSettings((x) => x.settings);
  return (
    <div className="recu-a5" style={{ width: LARGEUR }}>
      <header className="recu-entete">
        <div>
          <p className="recu-marque">{s?.storeName ?? 'NUALI ELECTRONIQUE'}</p>
          {s?.contactAddress && <p>{s.contactAddress}</p>}
          <p>{[s?.contactPhone, s?.contactEmail].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="recu-droite">
          <p className="recu-titre">Reçu de commande</p>
          <p>
            N° <strong>{o.orderNumber}</strong>
          </p>
          <p>{dateHeure(o.createdAt)}</p>
        </div>
      </header>
      <div className="recu-bande" />

      <section className="recu-blocs">
        <div>
          <p className="recu-label">Client</p>
          <p>
            <strong>
              {o.firstName} {o.lastName}
            </strong>
          </p>
          <p>{o.phone}</p>
          <p>{o.email}</p>
        </div>
        <div>
          <p className="recu-label">Livraison</p>
          <p>{o.addressLine1}</p>
          {o.addressLine2 && <p>{o.addressLine2}</p>}
          <p>
            {o.city}
            {o.deliveryZone ? ` · ${o.deliveryZone}` : ''}
          </p>
        </div>
      </section>

      <table className="recu-table">
        <thead>
          <tr>
            <th>Article</th>
            <th className="num">Qté</th>
            <th className="num">P.U.</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {o.items.map((i, k) => (
            <tr key={k}>
              <td>
                {i.productName}
                {i.variantName && i.variantName !== 'Standard' ? ` — ${i.variantName}` : ''}
                {i.sku && <span className="recu-sku"> ({i.sku})</span>}
              </td>
              <td className="num">{i.quantity}</td>
              <td className="num">{prix(i.unitPrice)}</td>
              <td className="num">{prix(i.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="recu-totaux">
        <p>
          <span>Sous-total</span>
          <span>{prix(o.subtotal)}</span>
        </p>
        {o.discountAmount > 0 && (
          <p>
            <span>Remise{o.couponCode ? ` (${o.couponCode})` : ''}</span>
            <span>− {prix(o.discountAmount)}</span>
          </p>
        )}
        <p>
          <span>Livraison</span>
          <span>{o.shippingFee > 0 ? prix(o.shippingFee) : 'Offerte'}</span>
        </p>
        <p className="recu-total">
          <span>Total à payer</span>
          <span>{prix(o.total)}</span>
        </p>
      </div>

      <section className="recu-pied">
        <p>
          Paiement : {o.payment ? libellePaiement[o.payment.status] : '—'} · Statut : {o.statusLabel} · Suivi
          : {o.trackingCode}
        </p>
        {o.notes && <p>Note : {o.notes}</p>}
        <p className="recu-merci">Merci pour votre confiance !</p>
      </section>
    </div>
  );
}

/**
 * Imprime le reçu seul, sur une page A5. Si le contenu dépasse (commande très longue), il est réduit
 * proportionnellement pour rester sur une seule page.
 */
export function ImpressionRecu({ o, onDone }: { o: OrderDetail; onDone: () => void }) {
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('impression-recu');
    const el = zone.current?.firstElementChild as HTMLElement | null;
    if (el) {
      el.style.zoom = '1';
      const h = el.scrollHeight;
      if (h > HAUTEUR) el.style.zoom = String(Math.floor((HAUTEUR / h) * 1000) / 1000);
    }
    const fin = () => {
      html.classList.remove('impression-recu');
      onDone();
    };
    window.addEventListener('afterprint', fin, { once: true });
    const t = window.setTimeout(() => window.print(), 150);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', fin);
      html.classList.remove('impression-recu');
    };
  }, [onDone]);
  return createPortal(
    <div className="zone-recu" ref={zone}>
      <RecuA5 o={o} />
    </div>,
    document.body,
  );
}
