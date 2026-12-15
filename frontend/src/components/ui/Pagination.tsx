import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

/** Pagination (pages numérotées à partir de 0 côté API, affichées à partir de 1). */
export function Pagination({ page, totalPages, onChange, className }: Props) {
  if (totalPages <= 1) return null;
  const pages: (number | '…')[] = [];
  for (let i = 0; i < totalPages; i++) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  const bouton = 'flex size-9 items-center justify-center rounded-lg border border-line transition-colors';
  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-1.5', className)}>
      <button
        type="button"
        className={cn(bouton, 'hover:border-primary disabled:opacity-40')}
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        aria-label="Page précédente"
      >
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="text-muted px-1">
            …
          </span>
        ) : (
          <button
            type="button"
            key={p}
            className={cn(
              bouton,
              p === page ? 'bg-electric border-electric text-white' : 'hover:border-primary',
            )}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p + 1}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(bouton, 'hover:border-primary disabled:opacity-40')}
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
        aria-label="Page suivante"
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
