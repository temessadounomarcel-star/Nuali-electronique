import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox, Input } from '@/components/ui/Field';
import type { Facets } from '@/types/api';
import { prix } from '@/utils/format';

export interface FiltreEtat {
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  promo: boolean;
  attrs: Record<string, string[]>;
}

function Bloc({
  titre,
  children,
  ouvertParDefaut = true,
}: {
  titre: string;
  children: ReactNode;
  ouvertParDefaut?: boolean;
}) {
  const [ouvert, setOuvert] = useState(ouvertParDefaut);
  return (
    <div className="border-line border-b py-4 last:border-0">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        className="flex w-full items-center justify-between text-sm font-semibold"
        aria-expanded={ouvert}
      >
        {titre}
        <ChevronDown className={`size-4 transition-transform ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && <div className="mt-3 space-y-2">{children}</div>}
    </div>
  );
}

function Prix({
  etat,
  facets,
  onChange,
}: {
  etat: FiltreEtat;
  facets: Facets | null;
  onChange: (min?: number, max?: number) => void;
}) {
  const [min, setMin] = useState(etat.minPrice?.toString() ?? '');
  const [max, setMax] = useState(etat.maxPrice?.toString() ?? '');
  const appliquer = (e: React.FormEvent) => {
    e.preventDefault();
    const a = min ? Number(min) : undefined;
    const b = max ? Number(max) : undefined;
    onChange(a, b);
  };
  return (
    <form onSubmit={appliquer} className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          placeholder={facets?.minPrice != null ? String(Math.floor(facets.minPrice)) : 'Min'}
          value={min}
          onChange={(e) => setMin(e.target.value)}
          aria-label="Prix minimum"
        />
        <span className="text-muted">–</span>
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          placeholder={facets?.maxPrice != null ? String(Math.ceil(facets.maxPrice)) : 'Max'}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          aria-label="Prix maximum"
        />
      </div>
      {facets?.minPrice != null && facets.maxPrice != null && (
        <p className="text-muted text-xs">
          De {prix(facets.minPrice)} à {prix(facets.maxPrice)}
        </p>
      )}
      <Button type="submit" size="sm" variant="soft" className="w-full">
        Appliquer
      </Button>
    </form>
  );
}

/** Filtres du catalogue, alimentés par les facettes calculées par le serveur. */
export function Filters({
  etat,
  facets,
  onChange,
  masquerPromo,
}: {
  etat: FiltreEtat;
  facets: Facets | null;
  onChange: (e: FiltreEtat) => void;
  masquerPromo?: boolean;
}) {
  const basculer = (liste: string[], v: string) =>
    liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v];
  const actifs =
    etat.brands.length +
    Object.values(etat.attrs).flat().length +
    (etat.inStock ? 1 : 0) +
    (etat.promo ? 1 : 0) +
    (etat.minPrice != null || etat.maxPrice != null ? 1 : 0);

  return (
    <div>
      {actifs > 0 && (
        <button
          type="button"
          onClick={() => onChange({ brands: [], inStock: false, promo: false, attrs: {} })}
          className="text-primary-ink mb-2 text-sm font-medium hover:underline"
        >
          Effacer les filtres ({actifs})
        </button>
      )}
      <Bloc titre="Disponibilité">
        <Checkbox
          label="En stock uniquement"
          checked={etat.inStock}
          onChange={(e) => onChange({ ...etat, inStock: e.target.checked })}
        />
        {!masquerPromo && (
          <Checkbox
            label="En promotion"
            checked={etat.promo}
            onChange={(e) => onChange({ ...etat, promo: e.target.checked })}
          />
        )}
      </Bloc>
      <Bloc titre="Prix">
        <Prix
          key={`${etat.minPrice}-${etat.maxPrice}`}
          etat={etat}
          facets={facets}
          onChange={(minPrice, maxPrice) => onChange({ ...etat, minPrice, maxPrice })}
        />
      </Bloc>
      {facets && facets.brands.length > 0 && (
        <Bloc titre="Marques">
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {facets.brands.map((b) => (
              <Checkbox
                key={b.slug}
                label={
                  <span className="flex w-full justify-between gap-2">
                    {b.name} <span className="text-muted text-xs">{b.count}</span>
                  </span>
                }
                className="w-full"
                checked={etat.brands.includes(b.slug)}
                onChange={() => onChange({ ...etat, brands: basculer(etat.brands, b.slug) })}
              />
            ))}
          </div>
        </Bloc>
      )}
      {facets?.attributes.map((a) => (
        <Bloc key={a.code} titre={a.name} ouvertParDefaut={(etat.attrs[a.code]?.length ?? 0) > 0}>
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {a.values.map((v) => (
              <Checkbox
                key={v.value}
                label={
                  <span className="flex w-full justify-between gap-2">
                    {v.label ?? v.value} <span className="text-muted text-xs">{v.count}</span>
                  </span>
                }
                className="w-full"
                checked={etat.attrs[a.code]?.includes(v.value) ?? false}
                onChange={() =>
                  onChange({
                    ...etat,
                    attrs: { ...etat.attrs, [a.code]: basculer(etat.attrs[a.code] ?? [], v.value) },
                  })
                }
              />
            ))}
          </div>
        </Bloc>
      ))}
    </div>
  );
}
