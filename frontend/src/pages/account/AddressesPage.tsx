import { zodResolver } from '@hookform/resolvers/zod';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Select } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi, meApi } from '@/services/api';
import type { Address } from '@/types/api';
import { schemaTelephone, vide } from '@/utils/validation';

const schema = z.object({
  label: z.string().trim().min(1, 'Donnez un nom à cette adresse.').max(60),
  recipientName: z.string().trim().min(2, 'Le destinataire est obligatoire.').max(160),
  phone: schemaTelephone,
  line1: z.string().trim().min(3, "L'adresse est obligatoire.").max(255),
  line2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(2, 'La ville est obligatoire.').max(100),
  zoneId: z.string(),
  isDefault: z.boolean(),
});
type Form = z.input<typeof schema>;

function Formulaire({ adresse, onDone }: { adresse: Address | null; onDone: () => void }) {
  const zones = useApi(() => catalogApi.zones(), []);
  const { pending, run } = useAction();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: adresse?.label ?? 'Domicile',
      recipientName: adresse?.recipientName ?? '',
      phone: adresse?.phone ?? '',
      line1: adresse?.line1 ?? '',
      line2: adresse?.line2 ?? '',
      city: adresse?.city ?? '',
      zoneId: adresse?.zoneId ? String(adresse.zoneId) : '',
      isDefault: adresse?.isDefault ?? false,
    },
  });

  const envoyer = handleSubmit(async (f) => {
    const v = schema.parse(f);
    const corps = { ...v, line2: vide(v.line2) ?? null, zoneId: v.zoneId ? Number(v.zoneId) : null };
    const r = await run(
      () => (adresse ? meApi.updateAddress(adresse.id, corps) : meApi.createAddress(corps)),
      'Adresse enregistrée',
    );
    if (r) onDone();
  });

  return (
    <form id="form-adresse" onSubmit={envoyer} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom de l'adresse" required error={errors.label?.message}>
        {(a) => <Input {...a} placeholder="Domicile, Bureau…" {...register('label')} />}
      </Field>
      <Field label="Destinataire" required error={errors.recipientName?.message}>
        {(a) => <Input {...a} autoComplete="name" {...register('recipientName')} />}
      </Field>
      <Field label="Téléphone" required error={errors.phone?.message}>
        {(a) => <Input {...a} type="tel" autoComplete="tel" {...register('phone')} />}
      </Field>
      <Field label="Ville" required error={errors.city?.message}>
        {(a) => <Input {...a} autoComplete="address-level2" {...register('city')} />}
      </Field>
      <Field label="Adresse" required error={errors.line1?.message} className="sm:col-span-2">
        {(a) => <Input {...a} autoComplete="address-line1" {...register('line1')} />}
      </Field>
      <Field label="Complément" error={errors.line2?.message}>
        {(a) => <Input {...a} autoComplete="address-line2" {...register('line2')} />}
      </Field>
      <Field label="Mode de livraison préféré">
        {(a) => (
          <Select {...a} {...register('zoneId')}>
            <option value="">—</option>
            {zones.data?.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Checkbox label="Adresse par défaut" {...register('isDefault')} className="sm:col-span-2" />
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function AddressesPage() {
  useTitle('Mes adresses');
  const { data, error, loading, reload } = useApi(() => meApi.addresses(), []);
  const [edition, setEdition] = useState<Address | null | undefined>(undefined);
  const confirmer = useConfirm();
  const { run } = useAction();

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const supprimer = async (a: Address) => {
    if (
      !(await confirmer({
        titre: 'Supprimer cette adresse ?',
        message: `${a.label} — ${a.line1}, ${a.city}`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    await run(() => meApi.deleteAddress(a.id), 'Adresse supprimée');
    reload();
  };
  const parDefaut = async (a: Address) => {
    await run(() => meApi.defaultAddress(a.id), 'Adresse par défaut modifiée');
    reload();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          icon={<Plus className="size-4" />}
          onClick={() => setEdition(null)}
          disabled={(data?.length ?? 0) >= 10}
        >
          Nouvelle adresse
        </Button>
      </div>
      {data?.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-12" />}
          titre="Aucune adresse enregistrée"
          texte="Enregistrez vos adresses pour commander plus vite."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data?.map((a) => (
            <div key={a.id} className="card flex flex-col gap-1 p-5 text-sm">
              <div className="mb-1 flex items-center gap-2">
                <span className="font-semibold">{a.label}</span>
                {a.isDefault && <Badge ton="info">Par défaut</Badge>}
              </div>
              <p>{a.recipientName}</p>
              <p className="text-muted">
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ''}
              </p>
              <p className="text-muted">{a.city}</p>
              <p className="text-muted">{a.phone}</p>
              {a.zoneName && <p className="text-muted text-xs">Livraison : {a.zoneName}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Pencil className="size-3.5" />}
                  onClick={() => setEdition(a)}
                >
                  Modifier
                </Button>
                {!a.isDefault && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Star className="size-3.5" />}
                    onClick={() => parDefaut(a)}
                  >
                    Par défaut
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600"
                  icon={<Trash2 className="size-3.5" />}
                  onClick={() => supprimer(a)}
                >
                  Supprimer
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={edition !== undefined}
        onClose={() => setEdition(undefined)}
        title={edition ? "Modifier l'adresse" : 'Nouvelle adresse'}
        size="lg"
      >
        {edition !== undefined && (
          <Formulaire
            key={edition?.id ?? 'nouvelle'}
            adresse={edition}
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
