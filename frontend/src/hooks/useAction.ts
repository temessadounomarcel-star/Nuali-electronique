import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { messageErreur } from '@/services/http';

/** Exécute une action serveur avec indicateur d'attente et messages de succès / d'erreur. */
export function useAction() {
  const [pending, setPending] = useState(false);
  const run = useCallback(async <R>(fn: () => Promise<R>, succes?: string): Promise<R | undefined> => {
    setPending(true);
    try {
      const r = await fn();
      if (succes) toast.success(succes);
      return r;
    } catch (e) {
      toast.error(messageErreur(e));
      return undefined;
    } finally {
      setPending(false);
    }
  }, []);
  return { pending, run };
}
