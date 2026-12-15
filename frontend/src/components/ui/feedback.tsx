import { AlertTriangle, Loader2, PackageOpen, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { messageErreur } from '@/services/http';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export function Spinner({ className, label = 'Chargement…' }: { className?: string; label?: string }) {
  return (
    <div role="status" className={cn('text-primary flex items-center justify-center gap-3 py-10', className)}>
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <span className="text-muted text-sm">{label}</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('bg-soft animate-pulse rounded-xl', className)} aria-hidden />;
}

export function EmptyState({
  titre,
  texte,
  action,
  icon,
}: {
  titre: string;
  texte?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      <div className="text-primary">{icon ?? <PackageOpen className="size-12" aria-hidden />}</div>
      <h3 className="text-lg font-semibold">{titre}</h3>
      {texte && <p className="text-muted max-w-md text-sm">{texte}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center">
      <AlertTriangle className="size-10 text-red-500" aria-hidden />
      <p className="text-muted max-w-md">{messageErreur(error, 'Impossible de charger les données.')}</p>
      {onRetry && (
        <Button variant="outline" size="sm" icon={<RefreshCw className="size-4" />} onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}

const tons = {
  neutral: 'bg-soft text-muted',
  info: 'bg-electric/12 text-primary-ink',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  danger: 'bg-red-500/15 text-red-700 dark:text-red-300',
  cyan: 'bg-jaune/25 text-amber-900 dark:text-jaune',
};

export type Ton = keyof typeof tons;

export function Badge({
  ton = 'neutral',
  children,
  className,
}: {
  ton?: Ton;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        tons[ton],
        className,
      )}
    >
      {children}
    </span>
  );
}
