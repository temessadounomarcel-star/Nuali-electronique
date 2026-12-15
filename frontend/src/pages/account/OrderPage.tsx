import { ArrowLeft, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { OrderView } from '@/components/order/OrderView';
import { ImpressionRecu } from '@/components/order/Recu';
import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { meApi } from '@/services/api';

export default function OrderPage() {
  const id = Number(useParams().id);
  const { data, error, loading, reload, setData } = useApi(() => meApi.order(id), [id]);
  useTitle(data ? `Commande ${data.orderNumber}` : 'Commande');
  const [annuler, setAnnuler] = useState(false);
  const [raison, setRaison] = useState('');
  const [imprimer, setImprimer] = useState(false);
  const finImpression = useCallback(() => setImprimer(false), []);
  const { pending, run } = useAction();

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;

  const confirmer = async () => {
    const r = await run(() => meApi.cancelOrder(id, raison.trim() || undefined), 'Commande annulée');
    if (r) {
      setData(r);
      setAnnuler(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/compte/commandes"
          className="text-muted hover:text-fg inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" /> Mes commandes
        </Link>
        <Button
          variant="outline"
          size="sm"
          icon={<Printer className="size-4" />}
          onClick={() => setImprimer(true)}
        >
          Imprimer le reçu
        </Button>
      </div>
      {imprimer && <ImpressionRecu o={data} onDone={finImpression} />}
      <OrderView
        o={data}
        actions={
          data.cancellable ? (
            <div className="flex justify-end">
              <Button variant="outline" className="text-red-600" onClick={() => setAnnuler(true)}>
                Annuler la commande
              </Button>
            </div>
          ) : null
        }
      />
      <Modal
        open={annuler}
        onClose={() => setAnnuler(false)}
        title="Annuler la commande"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAnnuler(false)}>
              Retour
            </Button>
            <Button variant="danger" loading={pending} onClick={confirmer}>
              Confirmer l'annulation
            </Button>
          </>
        }
      >
        <p className="text-muted mb-4 text-sm">
          L'annulation en ligne est possible tant que la commande n'a pas été confirmée par notre équipe.
        </p>
        <Field label="Motif (facultatif)">
          {(a) => (
            <Textarea {...a} value={raison} onChange={(e) => setRaison(e.target.value)} maxLength={500} />
          )}
        </Field>
      </Modal>
    </div>
  );
}
