import { Banknote, Check, ChevronRight, Clock, ShieldCheck, ShoppingCart, Truck, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { QuantityStepper } from '@/components/cart/QuantityStepper';
import { FavoriteButton } from '@/components/product/FavoriteButton';
import { Gallery } from '@/components/product/Gallery';
import { Price } from '@/components/product/Price';
import { ProductGrid } from '@/components/product/ProductGrid';
import { Rating } from '@/components/product/Rating';
import { Reviews } from '@/components/product/Reviews';
import { Button } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { useAddToCart } from '@/hooks/useAddToCart';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi } from '@/services/api';
import { probleme } from '@/services/http';
import { useCart } from '@/store/cart';
import { useSettings } from '@/store/settings';
import type { ProductDetail, Variant } from '@/types/api';
import { cn } from '@/utils/cn';
import { date, prix } from '@/utils/format';

const ONGLETS = [
  { id: 'description', l: 'Description' },
  { id: 'specs', l: 'Caractéristiques' },
  { id: 'avis', l: 'Avis clients' },
] as const;

function Disponibilite({ v }: { v: { inStock: boolean; stock: number } }) {
  if (!v.inStock) return <Badge ton="danger">Rupture de stock</Badge>;
  if (v.stock <= 5) return <Badge ton="warning">Plus que {v.stock} en stock</Badge>;
  return (
    <Badge ton="success">
      <Check className="size-3.5" /> En stock
    </Badge>
  );
}

function Fiche({ p }: { p: ProductDetail }) {
  const actives = p.variants;
  const premiere = actives.find((v) => v.inStock) ?? actives[0];
  const [varianteId, setVarianteId] = useState<number | undefined>(premiere?.id);
  const [quantite, setQuantite] = useState(1);
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]['id']>('description');
  const ajouter = useAddToCart();
  const navigate = useNavigate();
  const max = useCart((s) => s.max);
  const seuil = useSettings((s) => s.settings?.freeShippingThreshold);
  const v: Variant | undefined = actives.find((x) => x.id === varianteId) ?? premiere;
  const similaires = useApi(() => catalogApi.similar(p.slug), [p.slug]);
  const plafond = Math.max(1, Math.min(max, v?.stock ?? 1));
  // La photo de la variante choisie passe en tête de la galerie, suivie des photos du produit.
  const galerie = v?.image ? [{ id: -v.id, url: v.image, alt: `${p.name} — ${v.name}` }, ...p.images] : p.images;
  const avecPhotos = actives.some((x) => x.image);

  const ajout = (direct: boolean) => {
    if (!v) return;
    ajouter(
      {
        variantId: v.id,
        quantity: Math.min(quantite, plafond),
        slug: p.slug,
        name: p.name,
        variantName: v.name,
        image: v.image ?? p.images[0]?.url ?? null,
        price: v.finalPrice,
      },
      !direct,
    );
    if (direct) navigate('/commande');
  };

  return (
    <div className="container-nu py-8">
      <nav aria-label="Fil d'Ariane" className="text-muted mb-6 flex flex-wrap items-center gap-1 text-sm">
        <Link to="/" className="hover:text-fg">
          Accueil
        </Link>
        {p.breadcrumb.map((b) => (
          <span key={b.id} className="flex items-center gap-1">
            <ChevronRight className="size-3.5" />
            <Link to={`/categorie/${b.slug}`} className="hover:text-fg">
              {b.name}
            </Link>
          </span>
        ))}
      </nav>

      {/* grid-cols-1 (minmax(0,1fr)) : les vignettes défilent au lieu d'élargir la page sur mobile. */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Gallery key={v?.image ?? 'produit'} images={galerie} nom={p.name} />

        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {p.brand && (
              <Link to={`/catalogue?brand=${p.brand.slug}`} className="text-primary-ink text-sm font-semibold tracking-wider uppercase hover:underline">
                {p.brand.name}
              </Link>
            )}
            {p.isNew && <Badge ton="info">Nouveau</Badge>}
          </div>
          <h1 className="text-2xl leading-tight font-bold sm:text-3xl">{p.name}</h1>
          <div className="text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span>
              Réf. <span className="text-fg font-mono">{p.reference}</span>
            </span>
            {v?.sku && (
              <span>
                SKU <span className="text-fg font-mono">{v.sku}</span>
              </span>
            )}
            {p.ratingCount > 0 && (
              <button type="button" onClick={() => setOnglet('avis')} className="hover:text-fg">
                <Rating value={p.rating} count={p.ratingCount} />
              </button>
            )}
          </div>
          {p.shortDescription && <p className="text-muted">{p.shortDescription}</p>}

          <div className="card space-y-4 p-5">
            <Price price={v?.price ?? p.price} finalPrice={v?.finalPrice ?? p.finalPrice} discountPercent={p.discountPercent} size="lg" />
            {p.promotion && (
              <p className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
                <Clock className="size-4" /> {p.promotion.name} — jusqu'au {date(p.promotion.endsAt)}
              </p>
            )}
            {v && <Disponibilite v={v} />}

            {actives.length > 1 && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  Version{avecPhotos && v ? <span className="text-muted font-normal"> : {v.name}</span> : null}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {actives.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        setVarianteId(x.id);
                        setQuantite(1);
                      }}
                      aria-pressed={x.id === v?.id}
                      title={avecPhotos ? x.name : undefined}
                      className={cn(
                        'rounded-xl border text-left text-sm transition-colors',
                        avecPhotos ? 'flex w-24 flex-col items-center gap-1 p-1.5 text-center' : 'px-4 py-2',
                        x.id === v?.id ? 'border-electric bg-electric/10 ring-electric/30 ring-2' : 'border-line hover:border-primary',
                        !x.inStock && 'opacity-50',
                      )}
                    >
                      {avecPhotos && (
                        <ProductImage
                          src={x.image ?? p.images[0]?.url}
                          alt=""
                          className="bg-soft size-20 rounded-lg"
                          imgClassName="p-1"
                        />
                      )}
                      <span className={cn('block font-medium', avecPhotos && 'line-clamp-2 w-full text-xs leading-tight')}>
                        {x.name}
                      </span>
                      <span className="text-muted text-xs">{x.inStock ? prix(x.finalPrice) : 'Épuisé'}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {v?.inStock ? (
              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper value={Math.min(quantite, plafond)} onChange={setQuantite} max={plafond} />
                <Button size="lg" className="flex-1" icon={<ShoppingCart className="size-5" />} onClick={() => ajout(false)}>
                  Ajouter au panier
                </Button>
                <Button size="lg" variant="dark" icon={<Zap className="size-5" />} onClick={() => ajout(true)} className="w-full">
                  Acheter maintenant
                </Button>
              </div>
            ) : (
              <p className="text-muted text-sm">Cet article est momentanément indisponible. Ajoutez-le à vos favoris pour le retrouver facilement.</p>
            )}
            <FavoriteButton productId={p.id} withLabel className="w-full" />
          </div>

          <ul className="grid gap-3 text-sm sm:grid-cols-3">
            <li className="card flex items-center gap-2 p-3">
              <ShieldCheck className="text-primary size-5 shrink-0" />
              {p.warrantyMonths > 0 ? `Garantie ${p.warrantyMonths} mois` : 'Garantie légale'}
            </li>
            <li className="card flex items-center gap-2 p-3">
              <Truck className="text-primary size-5 shrink-0" />
              {seuil ? `Livraison offerte dès ${prix(seuil)}` : 'Livraison rapide'}
            </li>
            <li className="card flex items-center gap-2 p-3">
              <Banknote className="text-primary size-5 shrink-0" /> Paiement à la livraison
            </li>
          </ul>
        </div>
      </div>

      <section className="mt-14">
        <div className="border-line mb-6 flex gap-1 overflow-x-auto border-b" role="tablist">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={onglet === o.id}
              onClick={() => setOnglet(o.id)}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors',
                onglet === o.id ? 'border-electric text-primary-ink' : 'text-muted hover:text-fg border-transparent',
              )}
            >
              {o.l}
              {o.id === 'avis' && p.ratingCount > 0 ? ` (${p.ratingCount})` : ''}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {onglet === 'description' &&
            (p.description || p.descriptionImages.length > 0 ? (
              <div className="max-w-3xl space-y-6">
                {p.description && <div className="prose-nu break-words">{p.description}</div>}
                {p.descriptionImages.length > 0 && (
                  <div className="space-y-4">
                    {p.descriptionImages.map((img) => (
                      <img
                        key={img.id}
                        src={img.url}
                        alt={img.alt || p.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full rounded-2xl"
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted">Aucune description détaillée pour ce produit.</p>
            ))}
          {onglet === 'specs' &&
            (p.specs.length > 0 ? (
              <dl className="card max-w-3xl divide-y divide-[var(--nu-line)] overflow-hidden">
                {p.specs.map((s) => (
                  <div key={s.code} className="grid grid-cols-[minmax(7rem,14rem)_minmax(0,1fr)] gap-4 px-5 py-3 text-sm odd:bg-[var(--nu-soft)]/50">
                    <dt className="text-muted break-words">{s.name}</dt>
                    <dd className="font-medium break-words">{s.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-muted">Aucune caractéristique renseignée.</p>
            ))}
          {onglet === 'avis' && <Reviews slug={p.slug} productId={p.id} />}
        </div>
      </section>

      {similaires.data && similaires.data.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold">Produits similaires</h2>
          <ProductGrid produits={similaires.data.slice(0, 8)} />
        </section>
      )}
    </div>
  );
}

export default function ProductPage() {
  const { slug = '' } = useParams();
  const { data, error, loading, reload } = useApi(() => catalogApi.product(slug), [slug]);
  useTitle(data?.name ?? '');

  if (error) {
    if (probleme(error).status === 404) {
      return (
        <EmptyState
          titre="Produit introuvable"
          texte="Ce produit n'existe pas ou n'est plus disponible."
          action={
            <Link to="/catalogue" className="text-primary-ink font-medium hover:underline">
              Retour au catalogue
            </Link>
          }
        />
      );
    }
    return <ErrorState error={error} onRetry={reload} />;
  }
  if (loading || !data) {
    return (
      <div className="container-nu grid gap-10 py-10 lg:grid-cols-2">
        <Skeleton className="aspect-square" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }
  return <Fiche key={data.id} p={data} />;
}
