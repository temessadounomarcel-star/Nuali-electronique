import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Logo } from '@/components/layout/Logo';
import { useSettings } from '@/store/settings';
import type { AuthUser } from '@/types/api';
import { date } from '@/utils/format';
import { numeroMembre } from '@/utils/membre';
import { Avatar } from './Avatar';

/** Carte au format carte bancaire (85,6 × 54 mm), identique à l'écran et à l'impression. */
export function BadgeCarte({ user }: { user: AuthUser }) {
  const boutique = useSettings((s) => s.settings?.storeName) || 'NUALI ELECTRONIQUE';
  return (
    <div className="badge-carte bg-ink relative flex h-[54mm] w-[85.6mm] overflow-hidden rounded-[3mm] text-white shadow-lg">
      <div
        className="absolute inset-y-0 left-0 w-[2.2mm] bg-[linear-gradient(180deg,#ce1126_0_33.3%,#fcd116_33.3%_66.6%,#009460_66.6%_100%)]"
        aria-hidden
      />
      <div className="grid-tech absolute inset-0 opacity-60" aria-hidden />
      <div className="relative flex w-full gap-[4mm] p-[4mm] pl-[6mm]">
        <div className="flex flex-col items-center justify-between">
          <Avatar user={user} className="size-[24mm] rounded-[2mm] text-2xl ring-2 ring-white/20" />
          <span className="text-cyan font-mono text-[2.4mm] font-semibold tracking-wider">
            {numeroMembre(user)}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="origin-top-left scale-[0.8]">
            <Logo clair />
          </div>
          <div className="mt-auto min-w-0">
            <p className="text-[2.4mm] tracking-[0.2em] text-white/60 uppercase">
              {user.staff ? 'Personnel' : 'Client'}
            </p>
            <p className="font-display truncate text-[4.4mm] leading-tight font-bold">{user.firstName}</p>
            <p className="font-display truncate text-[4.4mm] leading-tight font-bold">
              {user.lastName.toUpperCase()}
            </p>
            <p className="bg-electric mt-[1.5mm] inline-block max-w-full truncate rounded-[1mm] px-[1.6mm] py-[0.5mm] text-[2.6mm] font-semibold">
              {user.staff ? user.roleName : `Membre ${boutique}`}
            </p>
            <p className="mt-[1.2mm] truncate text-[2.3mm] text-white/70">{user.email}</p>
            <p className="truncate text-[2.1mm] text-white/50">Membre depuis le {date(user.createdAt)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Impression du badge : la carte est copiée dans une zone réservée à l'impression et tout le reste de la page est
 * masqué le temps de l'impression (voir .zone-impression dans index.css).
 */
export function ImpressionBadge({ user, onDone }: { user: AuthUser; onDone: () => void }) {
  useEffect(() => {
    document.documentElement.classList.add('impression-badge');
    const fin = () => {
      document.documentElement.classList.remove('impression-badge');
      onDone();
    };
    window.addEventListener('afterprint', fin, { once: true });
    // Laisse le temps à la photo d'être chargée dans la zone d'impression.
    const t = window.setTimeout(() => window.print(), 300);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('afterprint', fin);
      document.documentElement.classList.remove('impression-badge');
    };
  }, [onDone]);
  return createPortal(
    <div className="zone-impression">
      <BadgeCarte user={user} />
    </div>,
    document.body,
  );
}
