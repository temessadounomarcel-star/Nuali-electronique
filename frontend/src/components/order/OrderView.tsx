import { Check, CircleDot, Package, Truck, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import type { OrderDetail, OrderStatus } from '@/types/api';
import { cn } from '@/utils/cn';
import { dateHeure, libellePaiement, prix, tonPaiement, tonStatut } from '@/utils/format';

const ETAPES: { s: OrderStatus; l: string; icon: typeof Check }[] = [
  { s: 'PENDING', l: 'Reçue', icon: CircleDot },
  { s: 'CONFIRMED', l: 'Confirmée', icon: Check },
  { s: 'PREPARING', l: 'En préparation', icon: Package },
  { s: 'SHIPPED', l: 'Expédiée', icon: Truck },
  { s: 'DELIVERED', l: 'Livrée', icon: Check },
];

/** Frise de suivi de livraison. */
export function Timeline({ o }: { o: OrderDetail }) {
  if (o.status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
        <X className="size-5 shrink-0" />
        <span>Commande annulée{o.cancelReason ? ` : ${o.cancelReason}` : ''}.</span>
      </div>
    );
  }
  const actuel = ETAPES.findIndex((e) => e.s === o.status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {ETAPES.map((e, k) => {
        const fait = k <= actuel;
        const Icone = e.icon;
        const quand = o.history.find((h) => h.status === e.s)?.createdAt;
        return (
          <li key={e.s} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span
                className={cn('h-0.5 flex-1', k === 0 ? 'opacity-0' : fait ? 'bg-electric' : 'bg-line')}
              />
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-full border-2',
                  fait ? 'bg-electric border-electric text-white' : 'border-line text-muted',
                  k === actuel && 'ring-electric/25 ring-4',
                )}
              >
                <Icone className="size-4" />
              </span>
              <span
                className={cn(
                  'h-0.5 flex-1',
                  k === ETAPES.length - 1 ? 'opacity-0' : k < actuel ? 'bg-electric' : 'bg-line',
                )}
              />
            </div>
            <span className={cn('mt-2 text-xs font-medium', !fait && 'text-muted')}>{e.l}</span>
            {quand && <span className="text-muted hidden text-[0.65rem] sm:block">{dateHeure(quand)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Détail d'une commande (suivi public, espace client, administration). */
export function OrderView({
  o,
  actions,
  lienProduits = true,
  personnel,
}: {
  o: OrderDetail;
  actions?: ReactNode;
  lienProduits?: boolean;
  personnel?: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="card space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-muted text-sm">Commande</p>
            <p className="font-display text-2xl font-bold">{o.orderNumber}</p>
            <p className="text-muted text-sm">Passée le {dateHeure(o.createdAt)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge ton={tonStatut[o.status]}>{o.statusLabel}</Badge>
            {o.payment && (
              <Badge ton={tonPaiement[o.payment.status]}>{libellePaiement[o.payment.status]}</Badge>
            )}
          </div>
        </div>
        <Timeline o={o} />
        {actions}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="card p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Articles</h2>
          <ul className="divide-y divide-[var(--nu-line)]">
            {o.items.map((i, k) => (
              <li key={k} className="flex items-center gap-4 py-3">
                <ProductImage
                  src={i.image}
                  alt=""
                  icon={null}
                  className="size-16 shrink-0 rounded-lg"
                  imgClassName="p-1"
                />
                <div className="min-w-0 flex-1 text-sm">
                  {lienProduits && i.productSlug ? (
                    <Link to={`/produit/${i.productSlug}`} className="hover:text-primary-ink font-medium">
                      {i.productName}
                    </Link>
                  ) : (
                    <span className="font-medium">{i.productName}</span>
                  )}
                  <p className="text-muted text-xs">
                    {i.variantName !== 'Standard' && `${i.variantName} · `}
                    {i.sku && `${i.sku} · `}
                    {i.quantity} × {prix(i.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-semibold">{prix(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="border-line mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Sous-total</dt>
              <dd>{prix(o.subtotal)}</dd>
            </div>
            {o.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <dt>Remise{o.couponCode ? ` (${o.couponCode})` : ''}</dt>
                <dd>-{prix(o.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Livraison{o.deliveryZone ? ` · ${o.deliveryZone}` : ''}</dt>
              <dd>{o.shippingFee > 0 ? prix(o.shippingFee) : 'Offerte'}</dd>
            </div>
            <div className="flex justify-between text-base font-bold">
              <dt>Total</dt>
              <dd>{prix(o.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-6">
          <div className="card space-y-1 p-5 text-sm">
            <h2 className="mb-2 font-semibold">Livraison</h2>
            <p className="font-medium">
              {o.firstName} {o.lastName}
            </p>
            <p>{o.addressLine1}</p>
            {o.addressLine2 && <p>{o.addressLine2}</p>}
            <p>{o.city}</p>
            <p className="text-muted pt-2">{o.phone}</p>
            <p className="text-muted break-all">{o.email}</p>
            {o.notes && <p className="bg-soft mt-3 rounded-lg p-3 text-xs">{o.notes}</p>}
          </div>
          <div className="card p-5 text-sm">
            <h2 className="mb-3 font-semibold">Historique</h2>
            <ol className="border-line space-y-3 border-l pl-4">
              {[...o.history].reverse().map((h, k) => (
                <li key={k} className="relative">
                  <span className="bg-electric absolute top-1.5 -left-[1.3rem] size-2 rounded-full" />
                  <p className="font-medium">{h.label}</p>
                  <p className="text-muted text-xs">
                    {dateHeure(h.createdAt)}
                    {personnel && h.by ? ` · ${h.by}` : ''}
                  </p>
                  {h.note && <p className="text-muted text-xs italic">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
