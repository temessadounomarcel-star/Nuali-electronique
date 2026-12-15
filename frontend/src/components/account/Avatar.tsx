import { useState } from 'react';
import { cn } from '@/utils/cn';

/** Photo de profil, ou initiales sur fond vert si aucune photo (ou si elle ne se charge pas). */
export function Avatar({
  user,
  className,
}: {
  user: { firstName: string; lastName: string; avatar?: string | null } | null | undefined;
  className?: string;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const initiales = `${user?.firstName.charAt(0) ?? ''}${user?.lastName.charAt(0) ?? ''}`.toUpperCase();
  const url = user?.avatar && user.avatar !== erreur ? user.avatar : null;
  return (
    <span
      className={cn(
        'bg-electric inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white select-none',
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" onError={() => setErreur(url)} />
      ) : (
        <span aria-hidden>{initiales || '?'}</span>
      )}
    </span>
  );
}
