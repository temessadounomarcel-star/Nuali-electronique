import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowRight, ArrowUpDown, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ProductCard } from '@/components/product/ProductCard';
import type { ProductCard as Produit } from '@/types/api';
import { cn } from '@/utils/cn';

export interface Collection {
  id: string;
  label: string;
  accroche: string;
  icon: LucideIcon;
  produits: Produit[];
  lien: string;
}

const TRIS = {
  selection: { l: 'Notre sélection', f: null },
  prix_asc: { l: 'Prix croissant', f: (a: Produit, b: Produit) => a.finalPrice - b.finalPrice },
  prix_desc: { l: 'Prix décroissant', f: (a: Produit, b: Produit) => b.finalPrice - a.finalPrice },
  note: {
    l: 'Mieux notés',
    f: (a: Produit, b: Produit) => (b.rating ?? 0) - (a.rating ?? 0) || b.ratingCount - a.ratingCount,
  },
  remise: { l: 'Plus grosses remises', f: (a: Produit, b: Produit) => b.discountPercent - a.discountPercent },
} as const;
type Tri = keyof typeof TRIS;

/**
 * Vitrine d'accueil : collections en onglets, filtre par catégorie, tri, puis galerie en mosaïque
 * (le premier produit en grand format). Les cartes se réorganisent avec une animation.
 */
export function Showcase({ collections }: { collections: Collection[] }) {
  const [id, setId] = useState(collections[0]?.id);
  const [categorie, setCategorie] = useState<string | null>(null);
  const [tri, setTri] = useState<Tri>('selection');
  const courante = collections.find((c) => c.id === id) ?? collections[0];

  const categories = useMemo(
    () => [...new Set(courante?.produits.map((p) => p.category).filter((c): c is string => !!c))].sort(),
    [courante],
  );
  const produits = useMemo(() => {
    let l = courante?.produits ?? [];
    if (categorie) l = l.filter((p) => p.category === categorie);
    const f = TRIS[tri].f;
    return f ? [...l].sort(f) : l;
  }, [courante, categorie, tri]);

  if (!courante) return null;
  const mosaique = tri === 'selection' && !categorie && produits.length >= 5;
  // En mosaïque, la grande carte occupe 2 colonnes (et 2 rangées dès sm) : on garde juste assez de petites
  // cartes pour remplir des rangées complètes à chaque largeur (2, 3 puis 4 colonnes).
  const petites = produits.length - 1;
  const garder = (premieres: number, parRangee: number) =>
    petites < premieres ? petites : premieres + Math.floor((petites - premieres) / parRangee) * parRangee;
  const visibilite = (i: number) =>
    !mosaique || i === 0
      ? ''
      : cn(
          i - 1 < garder(0, 2) ? 'block' : 'hidden',
          i - 1 < garder(2, 3) ? 'sm:block' : 'sm:hidden',
          i - 1 < garder(4, 4) ? 'lg:block' : 'lg:hidden',
        );

  return (
    <div>
      {/* Onglets des collections */}
      <LayoutGroup id="vitrine">
        <div
          role="tablist"
          aria-label="Collections"
          className="deborde-nu flex scrollbar-none gap-2 overflow-x-auto pb-1"
        >
          {collections.map(({ id: cid, label, icon: Icon, produits: ps }) => {
            const actif = cid === courante.id;
            return (
              <button
                key={cid}
                type="button"
                role="tab"
                aria-selected={actif}
                onClick={() => {
                  setId(cid);
                  setCategorie(null);
                }}
                className={cn(
                  'relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors',
                  actif ? 'text-white' : 'bg-soft text-muted hover:text-fg',
                )}
              >
                {actif && (
                  <motion.span
                    layoutId="onglet-actif"
                    className="bg-electric absolute inset-0 rounded-full"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="relative size-4" />
                <span className="relative">{label}</span>
                <span className={cn('relative text-xs', actif ? 'text-white/70' : 'text-muted')}>
                  {ps.length}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Accroche et tri, puis filtre par catégorie */}
      <div className="mt-5 flex items-center justify-between gap-4">
        <AnimatePresence mode="wait">
          <motion.p
            key={courante.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="text-muted text-sm"
          >
            {courante.accroche}
          </motion.p>
        </AnimatePresence>
        <label className="border-line bg-card flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs">
          <ArrowUpDown className="text-muted size-3.5" />
          <span className="sr-only">Trier</span>
          <select
            value={tri}
            onChange={(e) => setTri(e.target.value as Tri)}
            className="cursor-pointer bg-transparent font-medium outline-none"
          >
            {Object.entries(TRIS).map(([k, t]) => (
              <option key={k} value={k}>
                {t.l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-3">
        {categories.length > 1 && (
          <div
            className="deborde-nu flex scrollbar-none gap-1.5 overflow-x-auto"
            aria-label="Filtrer par catégorie"
          >
            {[null, ...categories].map((c) => (
              <button
                key={c ?? 'toutes'}
                type="button"
                onClick={() => setCategorie(c)}
                aria-pressed={categorie === c}
                className={cn(
                  'shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                  categorie === c
                    ? 'border-primary bg-electric/10 text-primary-ink'
                    : 'border-line hover:border-primary text-muted',
                )}
              >
                {c ?? 'Toutes'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Galerie */}
      <motion.div
        layout
        className="mt-6 grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {produits.map((p, k) => {
            const grand = mosaique && k === 0;
            return (
              <motion.div
                key={`${courante.id}-${p.id}`}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.35, delay: Math.min(k, 8) * 0.03, ease: [0.22, 1, 0.36, 1] }}
                className={cn(grand && 'col-span-2 sm:row-span-2', visibilite(k))}
              >
                <ProductCard p={p} vedette={grand} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
      {produits.length === 0 && (
        <p className="text-muted py-10 text-center text-sm">
          Aucun produit dans cette catégorie pour cette collection.
        </p>
      )}

      <div className="mt-8 flex justify-center">
        <Link
          to={courante.lien}
          className="border-line hover:border-primary hover:text-primary-ink group bg-card inline-flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold transition-colors"
        >
          Voir tout : {courante.label.toLowerCase()}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
