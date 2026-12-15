import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { QuantityStepper } from '@/components/cart/QuantityStepper';
import { Summary } from '@/components/cart/Summary';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { useCartQuote } from '@/hooks/useCartQuote';
import { useTitle } from '@/hooks/useTitle';
import { useCart } from '@/store/cart';
import { prix } from '@/utils/format';

export default function CartPage() {
  useTitle('Panier');
  const { items, setQuantite, retirer, vider, max } = useCart();
  const { quote, error } = useCartQuote();
  const parId = new Map(quote?.lines.map((l) => [l.variantId, l]));
  const bloque = quote?.lines.some((l) => !l.available);

  if (items.length === 0) {
    return (
      <div className="container-nu py-16">
        <EmptyState
          icon={<ShoppingBag className="size-14" />}
          titre="Votre panier est vide"
          texte="Parcourez nos catégories et ajoutez vos coups de cœur."
          action={<ButtonLink to="/catalogue">Voir le catalogue</ButtonLink>}
        />
      </div>
    );
  }

  return (
    <div className="container-nu py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Panier</h1>
        <button type="button" onClick={vider} className="text-muted text-sm hover:text-red-600">
          Vider le panier
        </button>
      </div>
      {error ? <ErrorState error={error} /> : null}
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="card divide-y divide-[var(--nu-line)]">
          {items.map((i) => {
            const l = parId.get(i.variantId);
            return (
              <li key={i.variantId} className="flex gap-4 p-4 sm:p-5">
                <Link to={`/produit/${i.slug}`} className="block size-24 shrink-0">
                  <ProductImage src={i.image} alt={i.name} icon={null} className="size-24 rounded-xl" imgClassName="p-2" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link to={`/produit/${i.slug}`} className="hover:text-primary-ink font-medium">
                    {i.name || 'Article'}
                  </Link>
                  {i.variantName && i.variantName !== 'Standard' && <p className="text-muted text-sm">{i.variantName}</p>}
                  {l && (
                    <p className="text-sm">
                      {prix(l.unitPrice)}
                      {l.originalPrice > l.unitPrice && <span className="text-muted ml-2 text-xs line-through">{prix(l.originalPrice)}</span>}
                    </p>
                  )}
                  {l?.message && <p className={l.available ? 'text-xs text-amber-600' : 'text-xs text-red-600'}>{l.message}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                    <QuantityStepper value={i.quantity} onChange={(q) => setQuantite(i.variantId, q)} max={Math.min(max, l?.maxQuantity || max)} />
                    <span className="font-semibold">{prix(l ? l.lineTotal : i.price * i.quantity)}</span>
                  </div>
                </div>
                <button type="button" onClick={() => retirer(i.variantId)} className="text-muted self-start p-1 hover:text-red-600" aria-label={`Retirer ${i.name}`}>
                  <Trash2 className="size-5" />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <Summary quote={quote} livraisonConnue={false}>
            <ButtonLink to="/commande" size="lg" className={bloque ? 'pointer-events-none w-full opacity-50' : 'w-full'} aria-disabled={bloque || undefined}>
              Passer la commande <ArrowRight className="size-4" />
            </ButtonLink>
            {bloque && <p className="text-xs text-red-600">Retirez les articles indisponibles pour continuer.</p>}
          </Summary>
          <Link to="/catalogue" className="text-primary-ink block text-center text-sm font-medium hover:underline">
            Continuer mes achats
          </Link>
        </div>
      </div>
    </div>
  );
}
