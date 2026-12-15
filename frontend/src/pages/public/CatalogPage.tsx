import { ChevronRight, LayoutGrid, List, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Filters, type FiltreEtat } from '@/components/catalog/Filters';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductGrid';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { IconeCategorie } from '@/components/ui/icons';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi, type ProductQuery } from '@/services/api';
import { cn } from '@/utils/cn';

const TRIS = [
  { v: 'default', l: 'Pertinence' },
  { v: 'popular', l: 'Popularité' },
  { v: 'newest', l: 'Nouveautés' },
  { v: 'price_asc', l: 'Prix croissant' },
  { v: 'price_desc', l: 'Prix décroissant' },
  { v: 'rating', l: 'Mieux notés' },
  { v: 'name', l: 'Nom (A → Z)' },
];

const nombre = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

/** Lecture de l'état des filtres depuis l'URL (partageable, compatible retour arrière). */
function lireFiltres(sp: URLSearchParams): FiltreEtat {
  const attrs: Record<string, string[]> = {};
  sp.forEach((v, k) => {
    if (k.startsWith('attr.')) (attrs[k.slice(5)] ??= []).push(v);
  });
  return {
    brands: sp.getAll('brand').flatMap((b) => b.split(',')).filter(Boolean),
    minPrice: nombre(sp.get('minPrice')),
    maxPrice: nombre(sp.get('maxPrice')),
    inStock: sp.get('inStock') === 'true',
    promo: sp.get('promo') === 'true',
    attrs,
  };
}

/** Catalogue : tous les produits, une catégorie (/categorie/:slug) ou les promotions. */
export default function CatalogPage({ mode = 'all' }: { mode?: 'all' | 'promo' }) {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const [filtresMobile, setFiltresMobile] = useState(false);
  const filtres = useMemo(() => lireFiltres(sp), [sp]);
  const q = sp.get('q') ?? '';
  const sort = sp.get('sort') ?? 'default';
  const page = Math.max(0, (nombre(sp.get('page')) ?? 1) - 1);
  const vue = sp.get('vue') === 'liste' ? 'liste' : 'grille';

  const categorie = useApi(() => (slug ? catalogApi.category(slug) : Promise.resolve(null)), [slug]);
  const requete: ProductQuery = {
    q: q || undefined,
    category: slug,
    brand: filtres.brands,
    minPrice: filtres.minPrice,
    maxPrice: filtres.maxPrice,
    inStock: filtres.inStock || undefined,
    promo: mode === 'promo' || filtres.promo || undefined,
    attrs: filtres.attrs,
    sort,
    page,
    size: 24,
  };
  const cle = JSON.stringify(requete);
  const produits = useApi(() => catalogApi.products(requete), [cle]);
  const { page: _p, sort: _s, size: _z, ...sansPage } = requete;
  const cleFacettes = JSON.stringify(sansPage);
  const facettes = useApi(() => catalogApi.facets(sansPage), [cleFacettes]);

  const titre = mode === 'promo' ? 'Promotions' : slug ? (categorie.data?.name ?? '') : q ? `Résultats pour « ${q} »` : 'Tous les produits';
  useTitle(titre);

  const maj = (modifs: Record<string, string | string[] | undefined>, garderPage = false) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(modifs)) {
      n.delete(k);
      if (Array.isArray(v)) v.forEach((x) => n.append(k, x));
      else if (v !== undefined && v !== '') n.set(k, v);
    }
    if (!garderPage) n.delete('page');
    setSp(n);
  };

  const appliquerFiltres = (f: FiltreEtat) => {
    const n = new URLSearchParams(sp);
    [...n.keys()].filter((k) => k.startsWith('attr.')).forEach((k) => n.delete(k));
    ['brand', 'minPrice', 'maxPrice', 'inStock', 'promo', 'page'].forEach((k) => n.delete(k));
    f.brands.forEach((b) => n.append('brand', b));
    if (f.minPrice != null) n.set('minPrice', String(f.minPrice));
    if (f.maxPrice != null) n.set('maxPrice', String(f.maxPrice));
    if (f.inStock) n.set('inStock', 'true');
    if (f.promo) n.set('promo', 'true');
    for (const [code, vals] of Object.entries(f.attrs)) vals.forEach((v) => n.append(`attr.${code}`, v));
    setSp(n);
  };

  if (slug && categorie.error) return <ErrorState error={categorie.error} onRetry={categorie.reload} />;

  const data = produits.data;
  const panneauFiltres = <Filters etat={filtres} facets={facettes.data ?? null} onChange={appliquerFiltres} masquerPromo={mode === 'promo'} />;

  return (
    <div className="container-nu py-8">
      <nav aria-label="Fil d'Ariane" className="text-muted mb-4 flex flex-wrap items-center gap-1 text-sm">
        <Link to="/" className="hover:text-fg">
          Accueil
        </Link>
        <ChevronRight className="size-3.5" />
        {slug && categorie.data ? (
          <>
            <Link to="/catalogue" className="hover:text-fg">
              Catalogue
            </Link>
            {categorie.data.breadcrumb.slice(0, -1).map((b) => (
              <span key={b.id} className="flex items-center gap-1">
                <ChevronRight className="size-3.5" />
                <Link to={`/categorie/${b.slug}`} className="hover:text-fg">
                  {b.name}
                </Link>
              </span>
            ))}
            <ChevronRight className="size-3.5" />
            <span className="text-fg">{categorie.data.name}</span>
          </>
        ) : (
          <span className="text-fg">{mode === 'promo' ? 'Promotions' : 'Catalogue'}</span>
        )}
      </nav>

      <header className="mb-6">
        <h1 className="text-3xl font-bold sm:text-4xl">{titre || ' '}</h1>
        {slug && categorie.data?.description && <p className="text-muted mt-2 max-w-3xl">{categorie.data.description}</p>}
        {slug && categorie.data && categorie.data.children.length > 0 && (
          <div className="scrollbar-none deborde-nu mt-5 flex gap-2 overflow-x-auto">
            {categorie.data.children.map((c) => (
              <Link
                key={c.id}
                to={`/categorie/${c.slug}`}
                className="border-line bg-card hover:border-primary flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors"
              >
                <IconeCategorie nom={c.icon} className="text-primary size-4" />
                {c.name}
                <span className="text-muted text-xs">{c.productCount}</span>
              </Link>
            ))}
          </div>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filtres">
          <div className="sticky top-36">{panneauFiltres}</div>
        </aside>

        <section aria-label="Produits">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" className="lg:hidden" icon={<SlidersHorizontal className="size-4" />} onClick={() => setFiltresMobile(true)}>
              Filtres
            </Button>
            <p className="text-muted text-sm" aria-live="polite">
              {data ? `${data.totalElements} produit${data.totalElements > 1 ? 's' : ''}` : ' '}
            </p>
            {q && (
              <button type="button" onClick={() => maj({ q: undefined })} className="bg-soft flex items-center gap-1 rounded-full px-3 py-1 text-xs">
                « {q} » <X className="size-3" aria-label="Retirer la recherche" />
              </button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <label className="sr-only" htmlFor="tri">
                Trier par
              </label>
              <Select id="tri" value={sort} onChange={(e) => maj({ sort: e.target.value === 'default' ? undefined : e.target.value })} className="h-9 w-auto">
                {TRIS.map((t) => (
                  <option key={t.v} value={t.v}>
                    {t.l}
                  </option>
                ))}
              </Select>
              <div className="border-line hidden rounded-xl border p-0.5 sm:flex" role="group" aria-label="Affichage">
                {(['grille', 'liste'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => maj({ vue: v === 'grille' ? undefined : v }, true)}
                    className={cn('rounded-lg p-1.5', vue === v ? 'bg-electric text-white' : 'text-muted hover:text-fg')}
                    aria-pressed={vue === v}
                    aria-label={v === 'grille' ? 'Affichage en grille' : 'Affichage en liste'}
                  >
                    {v === 'grille' ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {produits.error && !data ? (
            <ErrorState error={produits.error} onRetry={produits.reload} />
          ) : produits.loading && !data ? (
            <ProductGridSkeleton />
          ) : data && data.content.length === 0 ? (
            <EmptyState titre="Aucun produit trouvé" texte="Essayez d'élargir vos filtres ou de modifier votre recherche." />
          ) : data ? (
            <div className={cn('transition-opacity', produits.loading && 'opacity-60')}>
              <ProductGrid produits={data.content} list={vue === 'liste'} />
              <Pagination
                className="mt-10"
                page={data.page}
                totalPages={data.totalPages}
                onChange={(p) => {
                  maj({ page: p > 0 ? String(p + 1) : undefined }, true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          ) : null}
        </section>
      </div>

      <Modal open={filtresMobile} onClose={() => setFiltresMobile(false)} title="Filtres" footer={<Button onClick={() => setFiltresMobile(false)}>Voir les produits</Button>}>
        {panneauFiltres}
      </Modal>
    </div>
  );
}
