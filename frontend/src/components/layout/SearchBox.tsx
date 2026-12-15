import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ProductImage } from '@/components/ui/media';
import { useDebounce } from '@/hooks/useDebounce';
import { catalogApi } from '@/services/api';
import type { Suggestions } from '@/types/api';
import { cn } from '@/utils/cn';
import { prix } from '@/utils/format';

/** Recherche instantanée : suggestions de produits, catégories et marques dès 2 caractères. */
export function SearchBox({ className, onDone }: { className?: string; onDone?: () => void }) {
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const [res, setRes] = useState<{ q: string; data: Suggestions } | null>(null);
  const terme = useDebounce(q.trim(), 220);
  const navigate = useNavigate();
  const boite = useRef<HTMLDivElement>(null);
  const listeId = useId();

  useEffect(() => {
    if (terme.length < 2) return;
    let actif = true;
    catalogApi
      .suggest(terme)
      .then((data) => actif && setRes({ q: terme, data }))
      .catch(() => actif && setRes({ q: terme, data: { products: [], categories: [], brands: [] } }));
    return () => {
      actif = false;
    };
  }, [terme]);

  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (boite.current && !boite.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener('mousedown', clic);
    return () => document.removeEventListener('mousedown', clic);
  }, []);

  const fermer = () => {
    setOuvert(false);
    onDone?.();
  };

  const valider = (e: React.FormEvent) => {
    e.preventDefault();
    const t = q.trim();
    if (!t) return;
    fermer();
    navigate(`/catalogue?q=${encodeURIComponent(t)}`);
  };

  const chargement = terme.length >= 2 && res?.q !== terme;
  const data = terme.length >= 2 && res?.q === terme ? res.data : null;
  const vide = data && data.products.length + data.categories.length + data.brands.length === 0;

  return (
    <div ref={boite} className={cn('relative', className)}>
      <form onSubmit={valider} role="search">
        <label htmlFor={`${listeId}-q`} className="sr-only">
          Rechercher un produit
        </label>
        <Search
          className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
          aria-hidden
        />
        <input
          id={`${listeId}-q`}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOuvert(true);
          }}
          onFocus={() => setOuvert(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOuvert(false)}
          placeholder="Rechercher un smartphone, un PC, un câble…"
          autoComplete="off"
          aria-controls={listeId}
          aria-expanded={ouvert && terme.length >= 2}
          className="border-line bg-soft focus:border-primary focus:bg-card focus:ring-primary/20 h-11 w-full rounded-xl border pr-10 pl-10 text-sm transition-colors focus:ring-2 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ('')}
            className="text-muted hover:text-fg absolute top-1/2 right-3 -translate-y-1/2"
            aria-label="Effacer la recherche"
          >
            {chargement ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
          </button>
        )}
      </form>

      {ouvert && terme.length >= 2 && (data || chargement) && (
        <div
          id={listeId}
          className="card shadow-card absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto p-2"
        >
          {vide && <p className="text-muted p-4 text-center text-sm">Aucun résultat pour « {terme} ».</p>}
          {data && data.categories.length + data.brands.length > 0 && (
            <div className="flex flex-wrap gap-2 p-2">
              {data.categories.map((c) => (
                <Link
                  key={`c${c.id}`}
                  to={`/categorie/${c.slug}`}
                  onClick={fermer}
                  className="bg-soft hover:bg-line rounded-full px-3 py-1 text-xs"
                >
                  {c.name}
                </Link>
              ))}
              {data.brands.map((b) => (
                <Link
                  key={`b${b.id}`}
                  to={`/catalogue?brand=${b.slug}`}
                  onClick={fermer}
                  className="border-line hover:border-primary rounded-full border px-3 py-1 text-xs font-medium"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          )}
          {data?.products.map((p) => (
            <Link
              key={p.id}
              to={`/produit/${p.slug}`}
              onClick={fermer}
              className="hover:bg-soft flex items-center gap-3 rounded-xl p-2"
            >
              <ProductImage
                src={p.image}
                alt=""
                icon={null}
                className="size-12 shrink-0 rounded-lg"
                imgClassName="p-1"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{p.name}</span>
                <span className="text-muted text-xs">{p.brand}</span>
              </span>
              <span className="text-sm font-semibold">{prix(p.finalPrice)}</span>
            </Link>
          ))}
          {data && data.products.length > 0 && (
            <button
              type="button"
              onClick={valider}
              className="text-primary-ink w-full p-2 text-center text-sm font-medium hover:underline"
            >
              Voir tous les résultats
            </button>
          )}
        </div>
      )}
    </div>
  );
}
