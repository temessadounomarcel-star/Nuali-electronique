import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, Table } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input } from '@/components/ui/Field';
import { Badge, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import type { ZoneAdmin } from '@/types/api';
import { prix } from '@/utils/format';

function Formulaire({ z, onDone }: { z: ZoneAdmin | null; onDone: () => void }) {
  const [f, setF] = useState({
    name: z?.name ?? '',
    fee: z ? String(z.fee) : '0',
    delayLabel: z?.delayLabel ?? '',
    position: z?.position ?? 0,
    active: z?.active ?? true,
  });
  const { pending, run } = useAction();
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const corps = { ...f, fee: Number(f.fee) };
    const r = await run(
      () => (z ? adminApi.updateZone(z.id, corps) : adminApi.createZone(corps)),
      'Mode de livraison enregistré',
    );
    if (r) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom" required className="sm:col-span-2">
        {(p) => (
          <Input
            {...p}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            maxLength={100}
            required
            autoFocus
          />
        )}
      </Field>
      <Field label="Frais" required hint="0 pour gratuit.">
        {(p) => (
          <Input
            {...p}
            type="number"
            min={0}
            step="0.01"
            value={f.fee}
            onChange={(e) => setF({ ...f, fee: e.target.value })}
            required
          />
        )}
      </Field>
      <Field label="Délai affiché">
        {(p) => (
          <Input
            {...p}
            value={f.delayLabel}
            onChange={(e) => setF({ ...f, delayLabel: e.target.value })}
            maxLength={100}
            placeholder="24 à 48 h"
          />
        )}
      </Field>
      <Field label="Ordre">
        {(p) => (
          <Input
            {...p}
            type="number"
            min={0}
            value={f.position}
            onChange={(e) => setF({ ...f, position: Math.max(0, Number(e.target.value) || 0) })}
          />
        )}
      </Field>
      <div className="flex items-end pb-2">
        <Checkbox
          label="Proposé aux clients"
          checked={f.active}
          onChange={(e) => setF({ ...f, active: e.target.checked })}
        />
      </div>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function DeliveryPage() {
  useTitle('Livraison');
  const { data, error, loading, reload } = useApi(() => adminApi.zones(), []);
  const [edition, setEdition] = useState<ZoneAdmin | null | undefined>(undefined);
  const confirmer = useConfirm();
  const supprimer = async (z: ZoneAdmin) => {
    if (
      !(await confirmer({
        titre: 'Supprimer ce mode de livraison ?',
        message: `« ${z.name} »`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteZone(z.id);
      toast.success('Mode de livraison supprimé');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  return (
    <div>
      <AdminHeader
        titre="Livraison"
        description="Modes et frais de livraison proposés à la commande. La livraison offerte se règle dans Paramètres."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEdition(null)}>
            Nouveau mode
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Mode</th>
              <th>Délai</th>
              <th className="text-right">Frais</th>
              <th>Statut</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((z) => (
              <tr key={z.id}>
                <td className="font-medium">{z.name}</td>
                <td className="text-muted">{z.delayLabel ?? '—'}</td>
                <td className="text-right font-semibold tabular-nums">
                  {Number(z.fee) === 0 ? 'Gratuit' : prix(z.fee)}
                </td>
                <td>
                  <Badge ton={z.active ? 'success' : 'neutral'}>{z.active ? 'Actif' : 'Inactif'}</Badge>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <IconAction label="Modifier" onClick={() => setEdition(z)}>
                      <Pencil className="size-4" />
                    </IconAction>
                    <IconAction label="Supprimer" danger onClick={() => supprimer(z)}>
                      <Trash2 className="size-4" />
                    </IconAction>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Modal
        open={edition !== undefined}
        onClose={() => setEdition(undefined)}
        title={edition ? 'Modifier le mode de livraison' : 'Nouveau mode de livraison'}
      >
        {edition !== undefined && (
          <Formulaire
            key={edition?.id ?? 'n'}
            z={edition}
            onDone={() => {
              setEdition(undefined);
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
