import { useEffect } from 'react';

export function useTitle(titre: string) {
  useEffect(() => {
    document.title = titre
      ? `${titre} | NUALI ELECTRONIQUE`
      : 'NUALI ELECTRONIQUE — High-tech et accessoires';
  }, [titre]);
}
