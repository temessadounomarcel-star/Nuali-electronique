import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, ImageInput } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import type { BannerAdmin } from '@/types/api';

function Formulaire({ b, onDone }: { b: BannerAdmin | null; onDone: () => void }) {
  const [f, setF] = useState({
    title: b?.title ?? '',
    subtitle: b?.subtitle ?? '',
    linkUrl: b?.linkUrl ?? '',
    linkLabel: b?.linkLabel ?? '',
    position: b?.position ?? 0,
    active: b?.active ?? true,
    removeImage: false,
  });
  const [image, setImage] = useState<File | null>(null);
  const { pending, run } = useAction();
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return toast.error('Le titre est obligatoire.');
    const r = await run(
      () => (b ? adminApi.updateBanner(b.id, f, image) : adminApi.createBanner(f, image)),
      'Bannière enregistrée',
    );
    if (r) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Titre" required className="sm:col-span-2">
        {(p) => (
          <Input
            {...p}
            value={f.title}
            onChange={(e) => setF({ ...f, title: e.target.value })}
            maxLength={120}
            autoFocus
          />
        )}
      </Field>
      <Field label="Sous-titre" className="sm:col-span-2">
        {(p) => (
          <Input
            {...p}
            value={f.subtitle}
            onChange={(e) => setF({ ...f, subtitle: e.target.value })}
            maxLength={255}
          />
        )}
      </Field>
      <Field label="Lien" hint="Page interne (/promotions, /categorie/audio…) ou adresse https://">
        {(p) => (
          <Input
            {...p}
            value={f.linkUrl}
            onChange={(e) => setF({ ...f, linkUrl: e.target.value })}
            maxLength={255}
          />
        )}
      </Field>
      <Field label="Texte du bouton">
        {(p) => (
          <Input
            {...p}
            value={f.linkLabel}
            onChange={(e) => setF({ ...f, linkLabel: e.target.value })}
            maxLength={60}
            placeholder="Découvrir"
          />
        )}
      </Field>
      <Field label="Ordre d'affichage">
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
          label="Affichée sur l'accueil"
          checked={f.active}
          onChange={(e) => setF({ ...f, active: e.target.checked })}
        />
      </div>
      <div className="sm:col-span-2">
        <ImageInput
          label="Image de fond (format paysage conseillé, 1920 × 700)"
          fichier={image}
          actuelle={f.removeImage ? null : b?.image}
          onChange={(fi) => {
            setImage(fi);
            setF((x) => ({ ...x, removeImage: false }));
          }}
          onRemove={() => {
            setImage(null);
            setF((x) => ({ ...x, removeImage: true }));
          }}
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

export default function BannersPage() {
  useTitle('Bannières');
  const { data, error, loading, reload } = useApi(() => adminApi.banners(), []);
  const [edition, setEdition] = useState<BannerAdmin | null | undefined>(undefined);
  const confirmer = useConfirm();
  const supprimer = async (b: BannerAdmin) => {
    if (
      !(await confirmer({
        titre: 'Supprimer la bannière ?',
        message: `« ${b.title} »`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteBanner(b.id);
      toast.success('Bannière supprimée');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  return (
    <div>
      <AdminHeader
        titre="Bannières d'accueil"
        description="Diaporama affiché en haut de la page d'accueil. Sans bannière active, une présentation de la boutique est affichée."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEdition(null)}>
            Nouvelle bannière
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.length === 0 ? (
        <EmptyState titre="Aucune bannière" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data?.map((b) => (
            <div key={b.id} className="card overflow-hidden">
              <div className="bg-ink relative h-36">
                {b.image && <img src={b.image} alt="" className="size-full object-cover opacity-70" />}
                <div className="absolute inset-0 flex flex-col justify-end p-4 text-white">
                  <p className="font-display text-lg font-bold">{b.title}</p>
                  {b.subtitle && <p className="text-sm text-white/75">{b.subtitle}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 text-sm">
                <Badge ton={b.active ? 'success' : 'neutral'}>{b.active ? 'Active' : 'Masquée'}</Badge>
                <span className="text-muted flex-1 truncate text-xs">
                  Ordre {b.position}
                  {b.linkUrl ? ` · ${b.linkUrl}` : ''}
                </span>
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
        title={edition ? 'Modifier la bannière' : 'Nouvelle bannière'}
        size="lg"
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
