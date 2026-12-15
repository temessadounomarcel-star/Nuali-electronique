import { Star } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Rating({
  value,
  count,
  className,
  size = 'sm',
}: {
  value?: number | null;
  count?: number;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const v = value ?? 0;
  const icone = size === 'sm' ? 'size-3.5' : 'size-5';
  return (
    <span
      className={cn('inline-flex items-center gap-1', className)}
      aria-label={`Note ${v.toFixed(1)} sur 5`}
    >
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(icone, i <= Math.round(v) ? 'fill-amber-400 text-amber-400' : 'text-muted/30')}
            aria-hidden
          />
        ))}
      </span>
      {count !== undefined && <span className="text-muted text-xs">({count})</span>}
    </span>
  );
}
