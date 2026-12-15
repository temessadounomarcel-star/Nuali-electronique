import { Skeleton } from '@/components/ui/feedback';
import type { ProductCard as Produit } from '@/types/api';
import { cn } from '@/utils/cn';
import { ProductCard } from './ProductCard';

export function ProductGrid({
  produits,
  list,
  className,
}: {
  produits: Produit[];
  list?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        list ? 'flex flex-col gap-4' : 'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4',
        className,
      )}
    >
      {produits.map((p) => (
        <ProductCard key={p.id} p={p} list={list} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ n = 8, className }: { n?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4', className)}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card overflow-hidden">
          <Skeleton className="aspect-square rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
