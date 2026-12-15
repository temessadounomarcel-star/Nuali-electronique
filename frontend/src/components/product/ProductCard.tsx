import { ArrowRight, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { useAddToCart } from '@/hooks/useAddToCart';
import type { ProductCard as Produit } from '@/types/api';
import { cn } from '@/utils/cn';
import { FavoriteButton } from './FavoriteButton';
import { Price } from './Price';
import { Rating } from './Rating';

/**
 * Carte produit (grille, liste ou grand format « vedette » de la galerie d'accueil).
 * Ajout direct au panier quand le produit n'a qu'une variante.
 */
export function ProductCard({ p, list, vedette }: { p: Produit; list?: boolean; vedette?: boolean }) {
  const ajouter = useAddToCart();
  const ajoutDirect = p.inStock && p.variantCount <= 1 && p.defaultVariantId != null;
  const lien = `/produit/${p.slug}`;

  const ajout = () =>
    ajouter({
      variantId: p.defaultVariantId!,
      quantity: 1,
      slug: p.slug,
      name: p.name,
      variantName: 'Standard',
      image: p.image ?? null,
      price: p.finalPrice,
    });

  return (
    <article
      className={cn(
        'card text-fg group hover:border-primary/40 hover:shadow-card relative flex h-full overflow-hidden transition-all duration-300',
        list ? 'flex-row' : 'flex-col hover:-translate-y-1',
        vedette && 'from-jaune/[0.10] bg-gradient-to-br to-transparent',
      )}
    >
      <Link
        to={lien}
        className={cn(
          'relative block shrink-0 overflow-hidden',
          list
            ? 'w-36 sm:w-52'
            : vedette
              ? 'aspect-[4/3] sm:aspect-auto sm:min-h-0 sm:flex-1'
              : 'aspect-square',
        )}
        tabIndex={-1}
        aria-hidden
      >
        <ProductImage
          src={p.image}
          alt={p.name}
          icon={null}
          className="size-full"
          imgClassName={cn(
            'transition-transform duration-700 ease-out group-hover:scale-110',
            vedette && 'sm:p-10',
          )}
        />
        {!list && (
          <span
            className="from-ink/40 pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            aria-hidden
          />
        )}
      </Link>
      <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
        {vedette && (
          <Badge ton="info" className="bg-jaune text-ink">
            ★ Coup de cœur
          </Badge>
        )}
        {p.discountPercent > 0 && (
          <Badge ton="danger" className="bg-rouge text-white dark:text-white">
            -{p.discountPercent}%
          </Badge>
        )}
        {p.isNew && (
          <Badge ton="info" className="bg-electric text-white">
            Nouveau
          </Badge>
        )}
        {!p.inStock && <Badge ton="neutral">Rupture</Badge>}
      </div>
      <FavoriteButton productId={p.id} className="absolute top-3 right-3 z-10" />

      <div className={cn('flex min-w-0 flex-col gap-1.5 p-4', !vedette && 'flex-1', vedette && 'sm:p-6')}>
        <div className="flex items-center gap-2 text-xs">
          {p.brand && (
            <span className="text-primary-ink font-semibold tracking-wider uppercase">{p.brand}</span>
          )}
          {vedette && p.category && <span className="text-muted truncate">· {p.category}</span>}
        </div>
        <Link
          to={lien}
          className={cn(
            "hover:text-primary-ink line-clamp-2 leading-snug font-medium after:absolute after:inset-0 after:content-['']",
            vedette ? 'font-display text-lg font-bold sm:text-2xl' : 'text-sm',
          )}
        >
          {p.name}
        </Link>
        {p.ratingCount > 0 && <Rating value={p.rating} count={p.ratingCount} />}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price
            price={p.price}
            finalPrice={p.finalPrice}
            discountPercent={list || vedette ? p.discountPercent : undefined}
            size={vedette ? 'md' : 'sm'}
          />
          {ajoutDirect ? (
            <button
              type="button"
              onClick={ajout}
              className="bg-electric hover:bg-electric-dark hover:shadow-glow relative z-10 flex size-10 shrink-0 items-center justify-center rounded-xl text-white transition-all active:scale-95"
              aria-label={`Ajouter ${p.name} au panier`}
            >
              <ShoppingCart className="size-4.5" />
            </button>
          ) : (
            <span className="text-primary-ink flex shrink-0 items-center gap-1 text-xs font-medium">
              {p.inStock ? (
                <>
                  {p.variantCount} options
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </>
              ) : (
                <span className="text-muted">Indisponible</span>
              )}
            </span>
          )}
        </div>
        {p.inStock && p.stock > 0 && p.stock <= 3 && (
          <span className="text-xs font-medium text-amber-600">Vite ! Plus que {p.stock} en stock</span>
        )}
      </div>
    </article>
  );
}
