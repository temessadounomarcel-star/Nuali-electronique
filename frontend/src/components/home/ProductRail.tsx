import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { ProductCard } from '@/components/product/ProductCard';
import type { ProductCard as Produit } from '@/types/api';
import { cn } from '@/utils/cn';

/** Rangée horizontale de produits qui défile au doigt (aimantée), avec flèches sur grand écran. */
export function ProductRail({ produits, sombre }: { produits: Produit[]; sombre?: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const defiler = (sens: 1 | -1) =>
    rail.current?.scrollBy({ left: sens * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  const fleche = cn(
    'absolute top-1/3 z-10 hidden size-11 items-center justify-center rounded-full shadow-card transition hover:scale-105 lg:flex',
    sombre ? 'bg-white text-ink' : 'bg-card border-line border',
  );
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => defiler(-1)}
        className={cn(fleche, '-left-5')}
        aria-label="Produits précédents"
      >
        <ChevronLeft className="size-5" />
      </button>
      <div
        ref={rail}
        className="deborde-nu flex snap-x snap-mandatory scroll-px-5 scrollbar-none gap-3 overflow-x-auto pb-4 sm:scroll-px-8 sm:gap-5 md:scroll-px-12 lg:mx-0 lg:scroll-px-0 lg:px-0"
      >
        {produits.map((p) => (
          <div
            key={p.id}
            className="w-[68%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-3.75rem)/4)]"
          >
            <ProductCard p={p} />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => defiler(1)}
        className={cn(fleche, '-right-5')}
        aria-label="Produits suivants"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}
