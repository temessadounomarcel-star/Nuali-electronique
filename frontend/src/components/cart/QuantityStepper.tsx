import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

export function QuantityStepper({
  value,
  onChange,
  max,
  min = 1,
  className,
  label = 'Quantité',
}: {
  value: number;
  onChange: (v: number) => void;
  max: number;
  min?: number;
  className?: string;
  label?: string;
}) {
  const bouton =
    'flex size-9 items-center justify-center rounded-lg transition-colors hover:bg-soft disabled:opacity-40';
  return (
    <div
      className={cn('border-line bg-card inline-flex items-center rounded-xl border p-0.5', className)}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        className={bouton}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Diminuer"
      >
        <Minus className="size-4" />
      </button>
      <span className="w-9 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={bouton}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Augmenter"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
