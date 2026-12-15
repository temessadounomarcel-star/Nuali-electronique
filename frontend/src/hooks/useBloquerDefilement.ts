import { useEffect } from 'react';

/** Bloque le défilement de la page derrière un menu ou un panneau ouvert (mobile). */
export function useBloquerDefilement(actif: boolean) {
  useEffect(() => {
    if (!actif) return;
    const precedent = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = precedent;
    };
  }, [actif]);
}
