import { cn } from '@/utils/cn';
import { prix } from '@/utils/format';

/** Prix final, avec le prix barré et le pourcentage de remise quand une promotion s'applique. */
export function Price({
  price,
  finalPrice,
  discountPercent,
  className,
  size = 'md',
}: {
  price: number;
  finalPrice: number;
  discountPercent?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const promo = finalPrice < price;
  const tailles = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' };
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cn('font-display font-bold', tailles[size], promo && 'text-rouge dark:text-red-400')}>
        {prix(finalPrice)}
      </span>
      {promo && (
        <>
          <span className="text-muted text-sm line-through">{prix(price)}</span>
          {discountPercent ? (
            <span className="text-rouge text-xs font-semibold dark:text-red-400">-{discountPercent}%</span>
          ) : null}
        </>
      )}
    </div>
  );
}
