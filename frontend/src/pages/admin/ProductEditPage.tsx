import { ArrowLeft, ArrowRight, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { AdminHeader, Card, FORMATS_IMAGE, IconAction, Toggle } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur, probleme } from '@/services/http';
import type {
  CategoryAttribute,
  ImageDto,
  ProductAdminDetail,
  ProductRequest,
  VariantRequest,
} from '@/types/api';
import { aplatir } from '@/utils/categories';
import { cn } from '@/utils/cn';

const nouvelleVariante = (): VariantRequest => ({
  id: null,
  name: '',
  sku: '',
  price: null,
  active: true,
  initialStock: 0,
});

function versFormulaire(p?: ProductAdminDetail): ProductRequest {
  return {
    reference: p?.reference ?? '',
    name: p?.name ?? '',
    shortDescription: p?.shortDescription ?? '',
    description: p?.description ?? '',
    brandId: p?.brandId ?? null,
    categoryId: p?.categoryId ?? null,
    extraCategoryIds: p?.extraCategoryIds ?? [],
    price: p?.price ?? null,
    warrantyMonths: p?.warrantyMonths ?? 12,
    lowStockThreshold: p?.lowStockThreshold ?? 3,
    featured: p?.featured ?? false,
    active: p?.active ?? true,
    variants: p
      ? p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sku: v.sku ?? '',
          price: v.price ?? null,
          active: v.active,
          initialStock: null,
        }))
      : [{ ...nouvelleVariante(), name: 'Standard' }],
    attributes: p?.attributes ?? [],
  };
}

/** Saisie d'une caractéristique selon son type (texte, nombre, oui/non, liste). */
function ChampCaracteristique({
  a,
  valeur,
  onChange,
}: {
  a: CategoryAttribute;
  valeur: string;
  onChange: (v: string) => void;
}) {
  const label = `${a.name}${a.unit ? ` (${a.unit})` : ''}`;
  return (
    <Field
      label={label}
      required={a.required}
      hint={a.inheritedFrom ? `Hérité de ${a.inheritedFrom}` : undefined}
    >
      {(p) =>
        a.type === 'SELECT' ? (
          <Select {...p} value={valeur} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            {a.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        ) : a.type === 'BOOLEAN' ? (
          <Select {...p} value={valeur} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            <option value="true">Oui</option>
            <option value="false">Non</option>
          </Select>
        ) : (
          <Input
            {...p}
            type={a.type === 'NUMBER' ? 'number' : 'text'}
            step="any"
            value={valeur}
            onChange={(e) => onChange(e.target.value)}
            maxLength={255}
          />
        )
      }
    </Field>
  );
}

/** Les deux galeries gérées sur la fiche : photos du produit et images de la description. */
const GALERIES = {
  photos: {
    titre: 'Photos',
    max: 12,
    aide: "La première photo est l'image principale. Formats JPEG, PNG, WebP ou GIF, 5 Mo maximum chacune.",
    ajout: 'Ajouter des photos',
    principale: true,
    ajouter: adminApi.addImages,
    supprimer: adminApi.deleteImage,
    ordonner: adminApi.orderImages,
  },
  description: {
    titre: 'Images de la description',
    max: 20,
    aide: "Visuels détaillés affichés sous le texte de la description, dans l'ordre ci-dessous (bannières, schémas, mises en situation…). JPEG, PNG, WebP ou GIF, 5 Mo maximum chacune.",
    ajout: 'Ajouter des images',
    principale: false,
    ajouter: adminApi.addDescriptionImages,
    supprimer: adminApi.deleteDescriptionImage,
    ordonner: adminApi.orderDescriptionImages,
  },
} as const;

function Photos({
  id,
  images,
  onChange,
  type = 'photos',
}: {
  id: number;
  images: ImageDto[];
  onChange: (i: ImageDto[]) => void;
  type?: keyof typeof GALERIES;
}) {
  const g = GALERIES[type];
  const [envoi, setEnvoi] = useState(false);
  const confirmer = useConfirm();
  const agir = async (fn: () => Promise<ImageDto[]>, ok?: string) => {
    try {
      onChange(await fn());
      if (ok) toast.success(ok);
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  const ajouter = async (files: FileList | null) => {
    if (!files?.length) return;
    setEnvoi(true);
    await agir(() => g.ajouter(id, [...files]), 'Images ajoutées');
    setEnvoi(false);
  };
  const deplacer = (k: number, d: -1 | 1) => {
    const ids = images.map((i) => i.id);
    [ids[k], ids[k + d]] = [ids[k + d], ids[k]];
    void agir(() => g.ordonner(id, ids));
  };
  return (
    <Card titre={`${g.titre} (${images.length}/${g.max})`}>
      <p className="text-muted mb-3 text-xs">{g.aide}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((img, k) => (
          <figure key={img.id} className="border-line relative overflow-hidden rounded-xl border">
            <img src={img.url} alt="" className="bg-soft aspect-square w-full object-contain p-2" />
            {g.principale && k === 0 && (
              <span className="bg-electric absolute top-2 left-2 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold text-white">
                Principale
              </span>
            )}
            <figcaption className="bg-card flex justify-between p-1">
              <IconAction label="Déplacer vers la gauche" onClick={() => deplacer(k, -1)} disabled={k === 0}>
                <ArrowLeft className="size-4" />
              </IconAction>
              <IconAction
                label="Supprimer la photo"
                danger
                onClick={async () => {
                  if (
                    await confirmer({
                      titre: 'Supprimer cette photo ?',
                      message: 'Le fichier sera définitivement supprimé.',
                      danger: true,
                      confirmer: 'Supprimer',
                    })
                  )
                    void agir(() => g.supprimer(id, img.id), 'Image supprimée');
                }}
              >
                <Trash2 className="size-4" />
              </IconAction>
              <IconAction
                label="Déplacer vers la droite"
                onClick={() => deplacer(k, 1)}
                disabled={k === images.length - 1}
              >
                <ArrowRight className="size-4" />
              </IconAction>
            </figcaption>
          </figure>
        ))}
        {images.length < g.max && (
          <label className="border-line hover:border-primary text-muted flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm">
            {envoi ? (
              <Spinner label="Envoi…" />
            ) : (
              <>
                <ImagePlus className="size-7" /> {g.ajout}
              </>
            )}
            <input
              type="file"
              multiple
              accept={FORMATS_IMAGE}
              className="sr-only"
              disabled={envoi}
              onChange={(e) => {
                void ajouter(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>
    </Card>
  );
}

/** Vignette de la photo d'une variante : envoi, remplacement, suppression (variantes déjà enregistrées). */
function ImageVariante({
  produitId,
  variantId,
  url,
  nom,
  onChange,
}: {
  produitId?: number;
  variantId: number | null;
  url: string | null;
  nom: string;
  onChange: (url: string | null) => void;
}) {
  const [envoi, setEnvoi] = useState(false);
  const confirmer = useConfirm();
  if (!produitId || !variantId) {
    return (
      <div
        className="border-line text-muted flex size-16 items-center justify-center rounded-xl border-2 border-dashed text-center text-[0.6rem] leading-tight"
        title="Enregistrez le produit pour ajouter la photo de cette variante."
      >
        Photo après
        <br />
        enregistrement
      </div>
    );
  }
  const envoyer = async (file: File | undefined) => {
    if (!file) return;
    setEnvoi(true);
    try {
      onChange((await adminApi.setVariantImage(produitId, variantId, file)).image);
      toast.success('Photo de la variante enregistrée');
    } catch (e) {
      toast.error(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  };
  const retirer = async () => {
    if (
      !(await confirmer({
        titre: 'Retirer la photo de cette variante ?',
        message: 'La variante reprendra les photos du produit.',
        danger: true,
        confirmer: 'Retirer',
      }))
    )
      return;
    try {
      onChange((await adminApi.deleteVariantImage(produitId, variantId)).image);
      toast.success('Photo retirée');
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  return (
    <div className="relative size-16 shrink-0">
      <label
        className={cn(
          'hover:border-primary flex size-16 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2',
          url ? 'border-line' : 'border-line text-muted border-dashed',
        )}
        title={url ? 'Remplacer la photo de la variante' : 'Ajouter une photo pour cette variante'}
      >
        {envoi ? (
          <Spinner />
        ) : url ? (
          <img src={url} alt={nom} className="bg-soft size-full object-contain p-1" />
        ) : (
          <ImagePlus className="size-6" />
        )}
        <input
          type="file"
          accept={FORMATS_IMAGE}
          className="sr-only"
          disabled={envoi}
          aria-label={`Photo de la variante ${nom}`}
          onChange={(e) => {
            void envoyer(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {url && !envoi && (
        <button
          type="button"
          onClick={() => void retirer()}
          className="bg-card absolute -top-2 -right-2 rounded-full border border-red-300 p-0.5 text-red-500 shadow-sm"
          aria-label={`Retirer la photo de la variante ${nom}`}
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function Formulaire({
  produit,
  onSaved,
}: {
  produit?: ProductAdminDetail;
  onSaved: (p: ProductAdminDetail) => void;
}) {
  const navigate = useNavigate();
  const [f, setF] = useState<ProductRequest>(() => versFormulaire(produit));
  const [images, setImages] = useState<ImageDto[]>(produit?.images ?? []);
  const [imagesDescription, setImagesDescription] = useState<ImageDto[]>(produit?.descriptionImages ?? []);
  const [imagesVariantes, setImagesVariantes] = useState<Record<number, string | null>>(() =>
    Object.fromEntries((produit?.variants ?? []).map((v) => [v.id, v.image])),
  );
  const [envoi, setEnvoi] = useState(false);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const categories = useApi(() => adminApi.categories(), []);
  const marques = useApi(() => adminApi.brands(), []);
  const modele = useApi(
    () => (f.categoryId ? adminApi.categoryAttributes(f.categoryId) : Promise.resolve([])),
    [f.categoryId],
  );
  const liste = aplatir(categories.data ?? []);
  const maj = <K extends keyof ProductRequest>(k: K, v: ProductRequest[K]) => setF((x) => ({ ...x, [k]: v }));
  const majVariante = (i: number, v: Partial<VariantRequest>) =>
    setF((x) => ({ ...x, variants: x.variants.map((y, k) => (k === i ? { ...y, ...v } : y)) }));
  const valeurAttr = (id: number) => f.attributes.find((a) => a.attributeId === id)?.value ?? '';
  const majAttr = (id: number, value: string) =>
    setF((x) => ({
      ...x,
      attributes: [...x.attributes.filter((a) => a.attributeId !== id), { attributeId: id, value }],
    }));

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!f.name.trim()) err.name = 'Le nom est obligatoire.';
    if (!f.categoryId) err.categoryId = 'La catégorie est obligatoire.';
    if (f.price === null || Number.isNaN(f.price) || f.price < 0) err.price = 'Prix invalide.';
    if (f.variants.some((v) => !v.name.trim())) err.variants = 'Chaque variante doit avoir un nom.';
    modele.data
      ?.filter((a) => a.required && !valeurAttr(a.attributeId).trim())
      .forEach((a) => (err[`attr${a.attributeId}`] = `${a.name} est obligatoire.`));
    setErreurs(err);
    if (Object.keys(err).length) {
      toast.error('Corrigez les champs signalés.');
      return;
    }
    // Seules les caractéristiques du modèle de la catégorie, renseignées, sont envoyées.
    const permises = new Set(modele.data?.map((a) => a.attributeId));
    const corps: ProductRequest = {
      ...f,
      reference: f.reference.trim(),
      extraCategoryIds: f.extraCategoryIds.filter((c) => c !== f.categoryId),
      attributes: f.attributes.filter((a) => permises.has(a.attributeId) && a.value.trim() !== ''),
      variants: f.variants.map((v) => ({
        ...v,
        name: v.name.trim(),
        sku: v.sku.trim(),
        initialStock: v.id ? null : (v.initialStock ?? 0),
      })),
    };
    setEnvoi(true);
    try {
      const r = produit
        ? await adminApi.updateProduct(produit.id, corps)
        : await adminApi.createProduct(corps);
      toast.success(produit ? 'Produit enregistré' : 'Produit créé : ajoutez maintenant ses photos.');
      if (produit) {
        onSaved(r);
      } else {
        navigate(`/admin/produits/${r.id}`, { replace: true });
      }
    } catch (e2) {
      const p = probleme(e2);
      if (p.erreurs) setErreurs(p.erreurs);
      toast.error(messageErreur(e2));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <form onSubmit={enregistrer} noValidate className="space-y-6">
      <AdminHeader
        titre={produit ? produit.name : 'Nouveau produit'}
        description={
          produit
            ? `Réf. ${produit.reference} · ${produit.soldCount} vendu(s)`
            : 'Les photos (produit, variantes, description) se gèrent après la première sauvegarde.'
        }
        actions={
          <>
            <Link
              to="/admin/produits"
              className="text-muted hover:text-fg flex items-center gap-1 px-3 text-sm"
            >
              <ArrowLeft className="size-4" /> Retour
            </Link>
            <Button type="submit" loading={envoi}>
              Enregistrer
            </Button>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card titre="Informations">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom" required error={erreurs.name} className="sm:col-span-2">
                {(p) => (
                  <Input
                    {...p}
                    value={f.name}
                    onChange={(e) => maj('name', e.target.value)}
                    maxLength={160}
                  />
                )}
              </Field>
              <Field
                label="Référence"
                hint="Laisser vide pour une référence générée automatiquement."
                error={erreurs.reference}
              >
                {(p) => (
                  <Input
                    {...p}
                    value={f.reference}
                    onChange={(e) => maj('reference', e.target.value.toUpperCase())}
                    maxLength={40}
                    className="font-mono"
                  />
                )}
              </Field>
              <Field label="Marque">
                {(p) => (
                  <Select
                    {...p}
                    value={f.brandId ?? ''}
                    onChange={(e) => maj('brandId', e.target.value ? Number(e.target.value) : null)}
                  >
                    <option value="">Sans marque</option>
                    {marques.data?.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                        {b.active ? '' : ' (inactive)'}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Accroche" className="sm:col-span-2" hint="Une phrase affichée sous le nom.">
                {(p) => (
                  <Input
                    {...p}
                    value={f.shortDescription}
                    onChange={(e) => maj('shortDescription', e.target.value)}
                    maxLength={500}
                  />
                )}
              </Field>
              <Field label="Description" className="sm:col-span-2">
                {(p) => (
                  <Textarea
                    {...p}
                    rows={8}
                    value={f.description}
                    onChange={(e) => maj('description', e.target.value)}
                    maxLength={20000}
                  />
                )}
              </Field>
            </div>
          </Card>

          <Card
            titre="Variantes et stock"
            actions={
              <Button
                size="sm"
                variant="soft"
                icon={<Plus className="size-4" />}
                onClick={() => maj('variants', [...f.variants, nouvelleVariante()])}
                disabled={f.variants.length >= 50}
              >
                Ajouter une variante
              </Button>
            }
          >
            <p className="text-muted mb-3 text-xs">
              Couleur, capacité, version… La photo d'une variante l'illustre dans le choix de version, le
              panier et la commande ; sans photo, elle reprend celles du produit. Un prix vide reprend le prix
              du produit. Le stock des variantes existantes se gère dans{' '}
              <Link to="/admin/stocks" className="text-primary-ink underline">
                Stocks
              </Link>
              .
            </p>
            {erreurs.variants && <p className="mb-2 text-sm text-red-500">{erreurs.variants}</p>}
            <div className="space-y-3">
              {f.variants.map((v, i) => {
                const existante = produit?.variants.find((x) => x.id === v.id);
                return (
                  <div
                    key={v.id ?? `n${i}`}
                    className="border-line grid items-end gap-3 rounded-xl border p-3 sm:grid-cols-[auto_2fr_1.3fr_1fr_1fr_auto_auto]"
                  >
                    <ImageVariante
                      produitId={produit?.id}
                      variantId={existante?.id ?? null}
                      url={existante ? (imagesVariantes[existante.id] ?? null) : null}
                      nom={v.name || 'nouvelle variante'}
                      onChange={(url) =>
                        existante && setImagesVariantes((x) => ({ ...x, [existante.id]: url }))
                      }
                    />
                    <Field label="Nom">
                      {(p) => (
                        <Input
                          {...p}
                          value={v.name}
                          onChange={(e) => majVariante(i, { name: e.target.value })}
                          maxLength={120}
                          placeholder="Ex. 8 Go / 256 Go Noir"
                        />
                      )}
                    </Field>
                    <Field label="SKU">
                      {(p) => (
                        <Input
                          {...p}
                          value={v.sku}
                          onChange={(e) => majVariante(i, { sku: e.target.value.toUpperCase() })}
                          maxLength={60}
                          placeholder="Auto"
                          className="font-mono"
                        />
                      )}
                    </Field>
                    <Field label="Prix">
                      {(p) => (
                        <Input
                          {...p}
                          type="number"
                          min={0}
                          step="0.01"
                          value={v.price ?? ''}
                          onChange={(e) =>
                            majVariante(i, { price: e.target.value === '' ? null : Number(e.target.value) })
                          }
                          placeholder="Produit"
                        />
                      )}
                    </Field>
                    {existante ? (
                      <Field label="Stock">
                        {(p) => <Input {...p} value={existante.stock} disabled readOnly />}
                      </Field>
                    ) : (
                      <Field label="Stock initial">
                        {(p) => (
                          <Input
                            {...p}
                            type="number"
                            min={0}
                            value={v.initialStock ?? 0}
                            onChange={(e) =>
                              majVariante(i, { initialStock: Math.max(0, Number(e.target.value) || 0) })
                            }
                          />
                        )}
                      </Field>
                    )}
                    <div className="flex h-10 items-center">
                      <Toggle
                        checked={v.active}
                        onChange={(a) => majVariante(i, { active: a })}
                        label={v.active ? 'Désactiver la variante' : 'Activer la variante'}
                      />
                    </div>
                    <div className="flex h-10 items-center">
                      <IconAction
                        label="Retirer la variante"
                        danger
                        disabled={f.variants.length <= 1}
                        onClick={() =>
                          maj(
                            'variants',
                            f.variants.filter((_, k) => k !== i),
                          )
                        }
                      >
                        <Trash2 className="size-4" />
                      </IconAction>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card titre="Caractéristiques techniques">
            {!f.categoryId ? (
              <p className="text-muted text-sm">
                Choisissez d'abord une catégorie : ses caractéristiques s'afficheront ici.
              </p>
            ) : modele.loading ? (
              <Spinner />
            ) : modele.data?.length === 0 ? (
              <p className="text-muted text-sm">
                Cette catégorie n'a pas de modèle de caractéristiques.{' '}
                <Link to="/admin/categories" className="text-primary-ink underline">
                  Le définir
                </Link>
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {modele.data?.map((a) => (
                  <div key={a.attributeId}>
                    <ChampCaracteristique
                      a={a}
                      valeur={valeurAttr(a.attributeId)}
                      onChange={(v) => majAttr(a.attributeId, v)}
                    />
                    {erreurs[`attr${a.attributeId}`] && (
                      <p className="mt-1 text-xs text-red-500">{erreurs[`attr${a.attributeId}`]}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {produit && <Photos id={produit.id} images={images} onChange={setImages} />}
          {produit && (
            <Photos
              id={produit.id}
              type="description"
              images={imagesDescription}
              onChange={setImagesDescription}
            />
          )}
        </div>

        <div className="space-y-6">
          <Card titre="Publication">
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-3 text-sm">
                En ligne dans la boutique
                <Toggle checked={f.active} onChange={(v) => maj('active', v)} label="Produit en ligne" />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                Mis en avant (produits populaires)
                <Toggle checked={f.featured} onChange={(v) => maj('featured', v)} label="Mis en avant" />
              </label>
            </div>
          </Card>
          <Card titre="Prix et garantie">
            <div className="grid gap-4">
              <Field
                label="Prix de vente"
                required
                error={erreurs.price}
                hint="Les promotions se gèrent dans « Promotions et codes »."
              >
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    step="0.01"
                    value={f.price ?? ''}
                    onChange={(e) => maj('price', e.target.value === '' ? null : Number(e.target.value))}
                  />
                )}
              </Field>
              <Field label="Garantie (mois)">
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    max={120}
                    value={f.warrantyMonths}
                    onChange={(e) => maj('warrantyMonths', Math.max(0, Number(e.target.value) || 0))}
                  />
                )}
              </Field>
              <Field label="Seuil d'alerte stock faible">
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0}
                    value={f.lowStockThreshold}
                    onChange={(e) => maj('lowStockThreshold', Math.max(0, Number(e.target.value) || 0))}
                  />
                )}
              </Field>
            </div>
          </Card>
          <Card titre="Catégories">
            <Field label="Catégorie principale" required error={erreurs.categoryId}>
              {(p) => (
                <Select
                  {...p}
                  value={f.categoryId ?? ''}
                  onChange={(e) => maj('categoryId', e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Choisir…</option>
                  {liste.map((c) => (
                    <option key={c.id} value={c.id}>
                      {'   '.repeat(c.niveau)}
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <p className="mt-4 mb-2 text-sm font-medium">Catégories supplémentaires</p>
            <div className="border-line max-h-64 space-y-1.5 overflow-y-auto rounded-xl border p-3">
              {liste
                .filter((c) => c.id !== f.categoryId)
                .map((c) => (
                  <Checkbox
                    key={c.id}
                    label={c.chemin}
                    checked={f.extraCategoryIds.includes(c.id)}
                    onChange={(e) =>
                      maj(
                        'extraCategoryIds',
                        e.target.checked
                          ? [...f.extraCategoryIds, c.id]
                          : f.extraCategoryIds.filter((x) => x !== c.id),
                      )
                    }
                  />
                ))}
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}

export default function ProductEditPage() {
  const { id } = useParams();
  const nouveau = !id;
  const { data, error, loading, reload, setData } = useApi(
    () => (id ? adminApi.product(Number(id)) : Promise.resolve(undefined)),
    [id],
  );
  useTitle(nouveau ? 'Nouveau produit' : (data?.name ?? 'Produit'));
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!nouveau && (loading || !data)) return <Spinner />;
  return (
    <Formulaire key={data ? `${data.id}-${data.updatedAt}` : 'nouveau'} produit={data} onSaved={setData} />
  );
}
