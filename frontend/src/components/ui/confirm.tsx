import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmOptions {
  titre: string;
  message: ReactNode;
  confirmer?: string;
  danger?: boolean;
}

type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** Confirmation obligatoire avant les actions sensibles (suppression, annulation…). */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<(ConfirmOptions & { resoudre: (v: boolean) => void }) | null>(null);

  const confirmer = useCallback<ConfirmFn>(
    (o) => new Promise<boolean>((resoudre) => setEtat({ ...o, resoudre })),
    [],
  );

  const fermer = (v: boolean) => {
    etat?.resoudre(v);
    setEtat(null);
  };

  return (
    <ConfirmContext.Provider value={confirmer}>
      {children}
      <Modal
        open={etat !== null}
        onClose={() => fermer(false)}
        title={etat?.titre ?? ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => fermer(false)}>
              Annuler
            </Button>
            <Button variant={etat?.danger ? 'danger' : 'primary'} onClick={() => fermer(true)} autoFocus>
              {etat?.confirmer ?? 'Confirmer'}
            </Button>
          </>
        }
      >
        <div className="text-muted">{etat?.message}</div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm doit être utilisé dans ConfirmProvider');
  return ctx;
}
