import { ImagePlus } from 'lucide-react';
import { type ReactNode, useEffect, useMemo } from 'react';
import { cn } from '@/utils/cn';

export function AdminHeader({
  titre,
  description,
  actions,
}: {
  titre: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{titre}</h1>
        {description && <p className="text-muted mt-1 text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({
  titre,
  actions,
  children,
  className,
}: {
  titre?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('card p-5', className)}>
      {(titre || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {titre && <h2 className="font-semibold">{titre}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** Tableau d'administration (défilement horizontal sur petit écran). */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('border-line bg-card overflow-x-auto rounded-2xl border', className)}>
      <table className="[&_thead]:bg-soft [&_thead]:text-muted [&_tbody_tr]:border-line [&_tbody_tr:hover]:bg-soft/60 w-full min-w-[720px] text-left text-sm [&_tbody_tr]:border-t [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-xs [&_th]:font-semibold [&_th]:tracking-wide [&_th]:uppercase">
        {children}
      </table>
    </div>
  );
}

export function IconAction({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-lg p-1.5 transition-colors disabled:opacity-40',
        danger ? 'text-red-500 hover:bg-red-500/10' : 'text-muted hover:text-primary-ink hover:bg-soft',
      )}
    >
      {children}
    </button>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 [&>*]:min-w-40 [&>*]:flex-1 sm:[&>*]:w-auto sm:[&>*]:flex-initial">
      {children}
    </div>
  );
}

/** Interrupteur accessible (rôle switch). */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-electric' : 'bg-line',
      )}
    >
      <span
        className={cn(
          'inline-block size-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-5.5' : 'translate-x-0.5',
        )}
      />
    </button>
  );
}

export const FORMATS_IMAGE = 'image/jpeg,image/png,image/webp,image/gif';

/** Champ image : aperçu local du fichier choisi, sinon de l'image actuelle ; suppression possible. */
export function ImageInput({
  label,
  onChange,
  actuelle,
  fichier,
  onRemove,
}: {
  label: string;
  onChange: (f: File | null) => void;
  actuelle?: string | null;
  fichier?: File | null;
  onRemove?: () => void;
}) {
  const apercu = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier]);
  useEffect(
    () => () => {
      if (apercu) URL.revokeObjectURL(apercu);
    },
    [apercu],
  );
  const image = apercu ?? actuelle;
  return (
    <div className="flex items-center gap-3">
      <label className="border-line hover:border-primary flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 text-sm">
        {image ? (
          <img src={image} alt="" className="bg-soft size-14 rounded-lg object-contain" />
        ) : (
          <span className="bg-soft text-muted flex size-14 items-center justify-center rounded-lg">
            <ImagePlus className="size-5" />
          </span>
        )}
        <span className="flex-1">
          {label}
          <span className="text-muted block text-xs">JPEG, PNG, WebP ou GIF — 5 Mo max.</span>
        </span>
        <input
          type="file"
          accept={FORMATS_IMAGE}
          className="sr-only"
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        />
      </label>
      {image && onRemove && (
        <button type="button" onClick={onRemove} className="text-sm text-red-600 hover:underline">
          Retirer
        </button>
      )}
    </div>
  );
}

export function StatTile({
  label,
  valeur,
  detail,
  icon,
  ton = 'neutre',
}: {
  label: string;
  valeur: ReactNode;
  detail?: ReactNode;
  icon: ReactNode;
  ton?: 'neutre' | 'alerte' | 'danger';
}) {
  return (
    <div className="card flex items-start gap-4 p-5">
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-xl',
          ton === 'danger'
            ? 'bg-red-500/12 text-red-600'
            : ton === 'alerte'
              ? 'bg-amber-500/15 text-amber-600'
              : 'bg-electric/10 text-primary-ink',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-muted text-xs font-medium tracking-wide uppercase">{label}</p>
        <p className="font-display mt-1 text-2xl font-bold tabular-nums">{valeur}</p>
        {detail && <p className="text-muted mt-0.5 text-xs">{detail}</p>}
      </div>
    </div>
  );
}
