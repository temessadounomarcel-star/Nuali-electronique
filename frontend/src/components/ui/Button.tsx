import { Loader2 } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cn } from '@/utils/cn';

type Variante = 'primary' | 'outline' | 'ghost' | 'danger' | 'dark' | 'soft';
type Taille = 'sm' | 'md' | 'lg' | 'icon';

const base =
  'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 select-none whitespace-nowrap';
const variantes: Record<Variante, string> = {
  primary: 'bg-electric text-white hover:bg-electric-dark hover:shadow-glow active:scale-[.98]',
  outline: 'border border-line text-fg hover:border-primary hover:text-primary-ink bg-card',
  ghost: 'text-fg hover:bg-soft',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  dark: 'bg-ink text-white hover:bg-ink-soft dark:bg-white dark:text-ink dark:hover:bg-white/90',
  soft: 'bg-soft text-fg hover:bg-line',
};
const tailles: Record<Taille, string> = {
  sm: 'h-8 px-3 text-sm rounded-lg',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-12 px-6 rounded-xl',
  icon: 'size-10 rounded-xl',
};

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variante;
  size?: Taille;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(base, variantes[variant], tailles[size], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  icon,
  children,
  ...props
}: LinkProps & { variant?: Variante; size?: Taille; icon?: ReactNode }) {
  return (
    <Link className={cn(base, variantes[variant], tailles[size], className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}
