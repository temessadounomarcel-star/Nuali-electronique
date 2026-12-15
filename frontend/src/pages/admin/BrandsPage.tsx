import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, ImageInput } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import type { BrandAdmin } from '@/types/api';

function Formulaire({ b, onDone }: { b: BrandAdmin | null; onDone: () => void }) {
  const [f, setF] = useState({
    name: b?.name ?? '',
    description: b?.description ?? '',
    website: b?.website ?? '',
    featured: b?.featured ?? false,
    active: b?.active ?? true,
    removeLogo: false,
  });
  const [logo, setLogo] = useState<File | null>(null);
  const { pending, run } = useAction();
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error('Le nom est obligatoire.');
    const r = await run(
      () => (b ? adminApi.updateBrand(b.id, f, logo) : adminApi.createBrand(f, logo)),
      'Marque enregistrée',
    );
    if (r) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4">
      <Field label="Nom" required>
        {(p) => (
          <Input
            {...p}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            maxLength={100}
            autoFocus
          />
        )}
      </Field>
      <Field label="Site web">
        {(p) => (
          <Input
            {...p}
            type="url"
            value={f.website}
            onChange={(e) => setF({ ...f, website: e.target.value })}
            placeholder="https://"
            maxLength={255}
          />
        )}
      </Field>
      <Field label="Description">
        {(p) => (
          <Textarea
            {...p}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            maxLength={1000}
          />
        )}
      </Field>
      <ImageInput
        label="Logo"
        fichier={logo}
        actuelle={f.removeLogo ? null : b?.logo}
        onChange={(fi) => {
          setLogo(fi);
          setF((x) => ({ ...x, removeLogo: false }));
        }}
        onRemove={() => {
          setLogo(null);
          setF((x) => ({ ...x, removeLogo: true }));
        }}
      />
      <div className="flex flex-wrap gap-6">
        <Checkbox
          label="Active"
          checked={f.active}
          onChange={(e) => setF({ ...f, active: e.target.checked })}
        />
        <Checkbox
          label="Marque partenaire (affichée sur l'accueil)"
          checked={f.featured}
          onChange={(e) => setF({ ...f, featured: e.target.checked })}
        />
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function BrandsPage() {
  useTitle('Marques');
  const { data, error, loading, reload } = useApi(() => adminApi.brands(), []);
  const [edition, setEdition] = useState<BrandAdmin | null | undefined>(undefined);
  const confirmer = useConfirm();

  const supprimer = async (b: BrandAdmin) => {
    if (
      !(await confirmer({
        titre: 'Supprimer la marque ?',
        message: `« ${b.name} »`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteBrand(b.id);
      toast.success('Marque supprimée');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  return (
    <div>
      <AdminHeader
        titre="Marques"
        description="Logos, marques partenaires et visibilité."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEdition(null)}>
            Nouvelle marque
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.length === 0 ? (
        <EmptyState titre="Aucune marque" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {data?.map((b) => (
            <div key={b.id} className="card flex items-center gap-4 p-4">
              <span className="bg-soft flex size-16 shrink-0 items-center justify-center rounded-xl p-2">
                {b.logo ? (
                  <img src={b.logo} alt="" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="font-display text-lg font-bold">{b.name.charAt(0)}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate font-semibold">
                  {b.featured && (
                    <Star className="size-3.5 fill-amber-400 text-amber-400" aria-label="Partenaire" />
                  )}
                  {b.name}
                </p>
                <p className="text-muted text-xs">{b.productCount} produit(s)</p>
                {!b.active && <Badge className="mt-1">Inactive</Badge>}
              </div>
              <div className="flex flex-col gap-0.5">
                <IconAction label="Modifier" onClick={() => setEdition(b)}>
                  <Pencil className="size-4" />
                </IconAction>
                <IconAction label="Supprimer" danger onClick={() => supprimer(b)}>
                  <Trash2 className="size-4" />
                </IconAction>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={edition !== undefined}
        onClose={() => setEdition(undefined)}
        title={edition ? 'Modifier la marque' : 'Nouvelle marque'}
      >
        {edition !== undefined && (
          <Formulaire
            key={edition?.id ?? 'n'}
            b={edition}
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
