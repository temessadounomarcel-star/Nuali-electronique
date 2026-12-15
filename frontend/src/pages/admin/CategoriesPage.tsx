import { ArrowDown, ArrowUp, ListChecks, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, ImageInput, Toggle } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Badge, ErrorState, Spinner } from '@/components/ui/feedback';
import { ICONES, IconeCategorie } from '@/components/ui/icons';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import { useCategories } from '@/store/categories';
import type { CategoryAdmin, CategoryRequest } from '@/types/api';
import { aplatir } from '@/utils/categories';
import { cn } from '@/utils/cn';

function Formulaire({
  cat,
  parentId,
  arbre,
  onDone,
}: {
  cat: CategoryAdmin | null;
  parentId: number | null;
  arbre: CategoryAdmin[];
  onDone: () => void;
}) {
  const [f, setF] = useState<CategoryRequest>({
    parentId: cat?.parentId ?? parentId,
    name: cat?.name ?? '',
    slug: cat?.slug ?? '',
    description: cat?.description ?? '',
    icon: cat?.icon ?? '',
    position: cat?.position ?? 0,
    active: cat?.active ?? true,
    removeImage: false,
  });
  const [image, setImage] = useState<File | null>(null);
  const { pending, run } = useAction();
  const maj = <K extends keyof CategoryRequest>(k: K, v: CategoryRequest[K]) =>
    setF((x) => ({ ...x, [k]: v }));
  // Une catégorie ne peut pas être rangée sous elle-même ni sous ses descendantes.
  const interdits = new Set(cat ? [cat.id, ...aplatir(cat.children).map((c) => c.id)] : []);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error('Le nom est obligatoire.');
    const r = await run(
      () => (cat ? adminApi.updateCategory(cat.id, f, image) : adminApi.createCategory(f, image)),
      'Catégorie enregistrée',
    );
    if (r) onDone();
  };

  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom" required>
        {(p) => (
          <Input
            {...p}
            value={f.name}
            onChange={(e) => maj('name', e.target.value)}
            maxLength={100}
            autoFocus
          />
        )}
      </Field>
      <Field label="Identifiant d'URL" hint="Généré à partir du nom si vide.">
        {(p) => (
          <Input
            {...p}
            value={f.slug}
            onChange={(e) => maj('slug', e.target.value.toLowerCase())}
            maxLength={120}
            className="font-mono"
          />
        )}
      </Field>
      <Field label="Catégorie parente">
        {(p) => (
          <Select
            {...p}
            value={f.parentId ?? ''}
            onChange={(e) => maj('parentId', e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Aucune (catégorie principale)</option>
            {aplatir(arbre)
              .filter((c) => !interdits.has(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {'   '.repeat(c.niveau)}
                  {c.name}
                </option>
              ))}
          </Select>
        )}
      </Field>
      <Field label="Icône">
        {(p) => (
          <div className="flex items-center gap-2">
            <span className="bg-soft flex size-10 shrink-0 items-center justify-center rounded-xl">
              <IconeCategorie nom={f.icon} className="size-5" />
            </span>
            <Select {...p} value={f.icon} onChange={(e) => maj('icon', e.target.value)}>
              <option value="">Par défaut</option>
              {Object.keys(ICONES).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </div>
        )}
      </Field>
      <Field label="Description" className="sm:col-span-2">
        {(p) => (
          <Textarea
            {...p}
            value={f.description}
            onChange={(e) => maj('description', e.target.value)}
            maxLength={1000}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <ImageInput
          label="Image de la catégorie"
          fichier={image}
          actuelle={f.removeImage ? null : cat?.image}
          onChange={(fi) => {
            setImage(fi);
            maj('removeImage', false);
          }}
          onRemove={() => {
            setImage(null);
            maj('removeImage', true);
          }}
        />
      </div>
      <Checkbox
        label="Visible dans la boutique"
        checked={f.active}
        onChange={(e) => maj('active', e.target.checked)}
      />
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

/** Modèle de caractéristiques d'une catégorie (hérité par ses sous-catégories). */
function Modele({ cat, onDone }: { cat: CategoryAdmin; onDone: () => void }) {
  const tous = useApi(() => adminApi.attributes(), []);
  const actuel = useApi(() => adminApi.categoryAttributes(cat.id), [cat.id]);
  const [choix, setChoix] = useState<{ attributeId: number; required: boolean }[] | null>(null);
  const { pending, run } = useAction();
  if (tous.loading || actuel.loading) return <Spinner />;
  const herites = actuel.data?.filter((a) => a.inheritedFrom) ?? [];
  const propres =
    choix ??
    actuel.data
      ?.filter((a) => !a.inheritedFrom)
      .map((a) => ({ attributeId: a.attributeId, required: a.required })) ??
    [];
  const idsHerites = new Set(herites.map((a) => a.attributeId));
  const basculer = (id: number) =>
    setChoix(
      propres.some((p) => p.attributeId === id)
        ? propres.filter((p) => p.attributeId !== id)
        : [...propres, { attributeId: id, required: false }],
    );

  const enregistrer = async () => {
    const r = await run(
      () =>
        adminApi.setCategoryAttributes(
          cat.id,
          propres.map((p, i) => ({ ...p, position: i })),
        ),
      'Modèle enregistré',
    );
    if (r) onDone();
  };

  return (
    <div className="space-y-4">
      {herites.length > 0 && (
        <p className="text-muted text-sm">
          Hérités des catégories parentes : {herites.map((a) => a.name).join(', ')}.
        </p>
      )}
      <div className="border-line max-h-[50vh] divide-y divide-[var(--nu-line)] overflow-y-auto rounded-xl border">
        {tous.data
          ?.filter((a) => !idsHerites.has(a.id))
          .map((a) => {
            const sel = propres.find((p) => p.attributeId === a.id);
            return (
              <div key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <Checkbox
                  label={`${a.name}${a.unit ? ` (${a.unit})` : ''}`}
                  checked={Boolean(sel)}
                  onChange={() => basculer(a.id)}
                  className="flex-1"
                />
                <Badge>{a.type}</Badge>
                {sel && (
                  <Checkbox
                    label="Obligatoire"
                    checked={sel.required}
                    onChange={(e) =>
                      setChoix(
                        propres.map((p) =>
                          p.attributeId === a.id ? { ...p, required: e.target.checked } : p,
                        ),
                      )
                    }
                  />
                )}
              </div>
            );
          })}
      </div>
      <div className="flex justify-end">
        <Button onClick={enregistrer} loading={pending}>
          Enregistrer le modèle
        </Button>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  useTitle('Catégories');
  const { data, error, loading, reload } = useApi(() => adminApi.categories(), []);
  const [edition, setEdition] = useState<{ cat: CategoryAdmin | null; parentId: number | null } | null>(null);
  const [modele, setModele] = useState<CategoryAdmin | null>(null);
  const confirmer = useConfirm();
  const rafraichir = () => {
    reload();
    useCategories.setState({ charge: false });
  };

  const supprimer = async (c: CategoryAdmin) => {
    if (
      !(await confirmer({
        titre: 'Supprimer la catégorie ?',
        message: `« ${c.name} » sera supprimée définitivement.`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteCategory(c.id);
      toast.success('Catégorie supprimée');
      rafraichir();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const deplacer = async (freres: CategoryAdmin[], k: number, d: -1 | 1) => {
    const ids = freres.map((c) => c.id);
    [ids[k], ids[k + d]] = [ids[k + d], ids[k]];
    try {
      await adminApi.reorderCategories(freres[0].parentId ?? null, ids);
      rafraichir();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const activer = async (c: CategoryAdmin, active: boolean) => {
    try {
      await adminApi.updateCategory(c.id, {
        parentId: c.parentId,
        name: c.name,
        slug: c.slug,
        description: c.description ?? '',
        icon: c.icon ?? '',
        position: c.position,
        active,
        removeImage: false,
      });
      rafraichir();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const noeuds = (liste: CategoryAdmin[], niveau: number): React.ReactNode =>
    liste.map((c, k) => (
      <li key={c.id}>
        <div
          className={cn(
            'hover:bg-soft/60 flex items-center gap-3 rounded-xl px-3 py-2',
            niveau === 0 && 'font-semibold',
          )}
          style={{ paddingLeft: `${0.75 + niveau * 1.75}rem` }}
        >
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              niveau === 0 ? 'bg-electric/10 text-primary-ink' : 'bg-soft',
            )}
          >
            <IconeCategorie nom={c.icon} className="size-4.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className={cn('block truncate text-sm', !c.active && 'text-muted line-through')}>
              {c.name}
            </span>
            <span className="text-muted block text-xs font-normal">
              /{c.slug} · {c.productCount} produit(s)
            </span>
          </span>
          <Toggle
            checked={c.active}
            onChange={(v) => activer(c, v)}
            label={c.active ? 'Masquer' : 'Afficher'}
          />
          <div className="flex gap-0.5">
            <IconAction label="Monter" onClick={() => deplacer(liste, k, -1)} disabled={k === 0}>
              <ArrowUp className="size-4" />
            </IconAction>
            <IconAction
              label="Descendre"
              onClick={() => deplacer(liste, k, 1)}
              disabled={k === liste.length - 1}
            >
              <ArrowDown className="size-4" />
            </IconAction>
            <IconAction
              label="Ajouter une sous-catégorie"
              onClick={() => setEdition({ cat: null, parentId: c.id })}
            >
              <Plus className="size-4" />
            </IconAction>
            <IconAction label="Caractéristiques techniques" onClick={() => setModele(c)}>
              <ListChecks className="size-4" />
            </IconAction>
            <IconAction label="Modifier" onClick={() => setEdition({ cat: c, parentId: c.parentId })}>
              <Pencil className="size-4" />
            </IconAction>
            <IconAction label="Supprimer" danger onClick={() => supprimer(c)}>
              <Trash2 className="size-4" />
            </IconAction>
          </div>
        </div>
        {c.children.length > 0 && <ul>{noeuds(c.children, niveau + 1)}</ul>}
      </li>
    ));

  return (
    <div>
      <AdminHeader
        titre="Catégories"
        description="Arborescence de la boutique, images et modèles de caractéristiques techniques."
        actions={
          <Button
            icon={<Plus className="size-4" />}
            onClick={() => setEdition({ cat: null, parentId: null })}
          >
            Nouvelle catégorie
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : (
        <ul className="card space-y-0.5 p-2">{noeuds(data ?? [], 0)}</ul>
      )}
      <Modal
        open={edition !== null}
        onClose={() => setEdition(null)}
        title={edition?.cat ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        size="lg"
      >
        {edition && (
          <Formulaire
            key={edition.cat?.id ?? `n${edition.parentId}`}
            cat={edition.cat}
            parentId={edition.parentId}
            arbre={data ?? []}
            onDone={() => {
              setEdition(null);
              rafraichir();
            }}
          />
        )}
      </Modal>
      <Modal
        open={modele !== null}
        onClose={() => setModele(null)}
        title={`Caractéristiques : ${modele?.name ?? ''}`}
        size="lg"
      >
        {modele && <Modele key={modele.id} cat={modele} onDone={() => setModele(null)} />}
      </Modal>
    </div>
  );
}
