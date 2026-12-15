import { cn } from '@/utils/cn';

/** Logo NUALI ELECTRONIQUE (SVG, aucune ressource externe). */
export function Logo({ className, clair }: { className?: string; clair?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden>
        <defs>
          <linearGradient id="nu-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ce1126" />
            <stop offset="0.5" stopColor="#fcd116" />
            <stop offset="1" stopColor="#009460" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#0f0f10" />
        <path d="M18 46V18h6l16 19V18h6v28h-6L24 27v19z" fill="url(#nu-logo)" />
        <circle cx="49" cy="15" r="4" fill="#fcd116" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn('font-display text-lg font-bold tracking-[0.18em]', clair ? 'text-white' : 'text-fg')}
        >
          NUALI
        </span>
        <span
          className={cn(
            'text-[0.6rem] font-semibold tracking-[0.32em]',
            clair ? 'text-cyan' : 'text-primary-ink',
          )}
        >
          ELECTRONIQUE
        </span>
      </span>
    </span>
  );
}
