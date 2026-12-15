import { ArrowLeft, Banknote, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { OrderView } from '@/components/order/OrderView';
import { ImpressionRecu } from '@/components/order/Recu';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { usePermission } from '@/routes/permissions';
import { adminApi } from '@/services/admin';
import type { OrderStatus, PaymentStatus } from '@/types/api';
import { actionStatut, libellePaiement } from '@/utils/format';

export default function OrderPage() {
  const id = Number(useParams().id);
  const { data, error, loading, reload, setData } = useApi(() => adminApi.order(id), [id]);
  useTitle(data ? `Commande ${data.orderNumber}` : 'Commande');
  const [cible, setCible] = useState<OrderStatus | null>(null);
  const [imprimer, setImprimer] = useState(false);
  const finImpression = useCallback(() => setImprimer(false), []);
  const [note, setNote] = useState('');
  const [paiement, setPaiement] = useState<PaymentStatus | null>(null);
  const [ref, setRef] = useState('');
  const { pending, run } = useAction();
  const voirClients = usePermission('CUSTOMER_VIEW', 'CUSTOMER_MANAGE');

  if (loading) return <Spinner />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;

  const changer = async () => {
    if (!cible) return;
    const r = await run(() => adminApi.orderStatus(id, cible, note.trim() || undefined), 'Statut mis à jour');
    if (r) {
      setData(r);
      setCible(null);
      setNote('');
    }
  };
  const payer = async () => {
    if (!paiement) return;
    const r = await run(
      () => adminApi.orderPayment(id, paiement, ref.trim() || undefined),
      'Paiement mis à jour',
    );
    if (r) {
      setData(r);
      setPaiement(null);
      setRef('');
    }
  };
  const statutsPaiement: PaymentStatus[] =
    data.payment?.status === 'PAID' ? ['REFUNDED'] : data.payment?.status === 'PENDING' ? ['PAID'] : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/admin/commandes"
          className="text-muted hover:text-fg inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" /> Commandes
        </Link>
        <div className="flex gap-2">
          {voirClients && data.userId && (
            <Link
              to={`/admin/clients?id=${data.userId}`}
              className="text-primary-ink px-3 text-sm hover:underline"
            >
              Fiche client
            </Link>
          )}
          <Button
            variant="outline"
            size="sm"
            icon={<Printer className="size-4" />}
            onClick={() => setImprimer(true)}
          >
            Imprimer le reçu
          </Button>
        </div>
      </div>
      {imprimer && <ImpressionRecu o={data} onDone={finImpression} />}
      <OrderView
        o={data}
        lienProduits={false}
        personnel
        actions={
          (data.nextStatuses.length > 0 || statutsPaiement.length > 0) && (
            <div className="border-line flex flex-wrap gap-2 border-t pt-4 print:hidden">
              {data.nextStatuses.map((s) => (
                <Button
                  key={s}
                  variant={s === 'CANCELLED' ? 'outline' : 'primary'}
                  className={s === 'CANCELLED' ? 'text-red-600' : ''}
                  onClick={() => setCible(s)}
                >
                  {actionStatut[s]}
                </Button>
              ))}
              {statutsPaiement.map((p) => (
                <Button
                  key={p}
                  variant="soft"
                  icon={<Banknote className="size-4" />}
                  onClick={() => setPaiement(p)}
                >
                  {p === 'PAID' ? 'Marquer payée' : 'Marquer remboursée'}
                </Button>
              ))}
            </div>
          )
        }
      />
      <Modal
        open={cible !== null}
        onClose={() => setCible(null)}
        title={cible ? actionStatut[cible] : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCible(null)}>
              Retour
            </Button>
            <Button
              variant={cible === 'CANCELLED' ? 'danger' : 'primary'}
              loading={pending}
              onClick={changer}
            >
              Confirmer
            </Button>
          </>
        }
      >
        {cible === 'CANCELLED' && (
          <p className="text-muted mb-3 text-sm">
            Le stock des articles sera restitué et le code promo éventuel libéré. Le client est prévenu par
            e-mail.
          </p>
        )}
        {cible === 'DELIVERED' && (
          <p className="text-muted mb-3 text-sm">Le paiement à la livraison sera marqué comme encaissé.</p>
        )}
        <Field label="Note (visible dans l'historique)">
          {(p) => <Textarea {...p} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />}
        </Field>
      </Modal>
      <Modal
        open={paiement !== null}
        onClose={() => setPaiement(null)}
        title={paiement ? `Paiement : ${libellePaiement[paiement]}` : ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPaiement(null)}>
              Retour
            </Button>
            <Button loading={pending} onClick={payer}>
              Confirmer
            </Button>
          </>
        }
      >
        <Field label="Référence (reçu, bordereau…)">
          {(p) => <Input {...p} value={ref} onChange={(e) => setRef(e.target.value)} maxLength={100} />}
        </Field>
      </Modal>
    </div>
  );
}
