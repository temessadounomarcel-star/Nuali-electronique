import { useCallback, useEffect, useRef, useState } from 'react';

const memes = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

/**
 * Chargement de données simple : état de chargement, erreur, rechargement.
 * Les réponses arrivées après un changement de dépendances sont ignorées.
 * « loading » est dérivé : vrai tant que le résultat affiché ne correspond pas aux dépendances courantes.
 */
export function useApi<T>(charger: () => Promise<T>, deps: readonly unknown[]) {
  const [etat, setEtat] = useState<{ data?: T; error?: unknown; cle?: readonly unknown[] }>({});
  const [version, setVersion] = useState(0);
  const chargerRef = useRef(charger);
  useEffect(() => {
    chargerRef.current = charger;
  });
  const cle = [...deps, version];

  useEffect(() => {
    let actif = true;
    chargerRef
      .current()
      .then((data) => actif && setEtat({ data, cle }))
      .catch((error: unknown) => actif && setEtat((e) => ({ data: e.data, error, cle })));
    return () => {
      actif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, cle);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data: T) => setEtat((e) => ({ ...e, data, error: undefined })), []);
  const loading = !etat.cle || !memes(etat.cle, cle);
  return { data: etat.data, error: loading ? undefined : etat.error, loading, reload, setData };
}
