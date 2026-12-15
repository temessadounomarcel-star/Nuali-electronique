import { AlertTriangle, ArrowDownToLine, History, PackageX, Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AdminHeader, FilterBar, StatTile, Table } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { usePermission } from '@/routes/permissions';
import { adminApi } from '@/services/admin';
import type { StockMovementType, StockRow } from '@/types/api';
import { cn } from '@/utils/cn';
import { dateHeure, libelleMouvement } from '@/utils/format';

const TYPES_MANUELS: { v: StockMovementType; l: string; aide: string }[] = [
  { v: 'IN', l: 'Entrée', aide: 'Réception fournisseur : la quantité est ajoutée au stock.' },
  { v: 'OUT', l: 'Sortie', aide: 'Casse, perte, usage interne : la quantité est retirée du stock.' },
  { v: 'ADJUSTMENT', l: 'Inventaire', aide: 'Le stock est remplacé par la quantité comptée.' },
];

function Mouvement({ ligne, onDone }: { ligne: StockRow; onDone: () => void }) {
  const [type, setType] = useState<StockMovementType>('IN');
  const [quantite, setQuantite] = useState(type === 'ADJUSTMENT' ? ligne.quantity : 1);
  const [raison, setRaison] = useState('');
  const { pending, run } = useAction();
  const apres =
    type === 'IN' ? ligne.quantity + quantite : type === 'OUT' ? ligne.quantity - quantite : quantite;

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(
      () =>
        adminApi.move({
          variantId: ligne.variantId,
          type,
          quantity: quantite,
          reason: raison.trim() || undefined,
        }),
      'Mouvement enregistré',
    );
    if (r) onDone();
  };

  return (
    <form onSubmit={envoyer} className="space-y-4">
      <p className="text-sm">
        <strong>{ligne.productName}</strong>
        {ligne.variantName !== 'Standard' && ` — ${ligne.variantName}`}
        <span className="text-muted"> · stock actuel : {ligne.quantity}</span>
      </p>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Type de mouvement">
        {TYPES_MANUELS.map((t) => (
          <button
            key={t.v}
            type="button"
            role="radio"
            aria-checked={type === t.v}
            onClick={() => {
              setType(t.v);
              setQuantite(t.v === 'ADJUSTMENT' ? ligne.quantity : 1);
            }}
            className={cn(
              'rounded-xl border p-3 text-sm font-medium',
              type === t.v ? 'border-electric bg-electric/10' : 'border-line hover:border-primary/50',
            )}
          >
            {t.l}
          </button>
        ))}
      </div>
      <p className="text-muted text-xs">{TYPES_MANUELS.find((t) => t.v === type)?.aide}</p>
      <Field label={type === 'ADJUSTMENT' ? 'Quantité comptée' : 'Quantité'} required>
        {(p) => (
          <Input
            {...p}
            type="number"
            min={type === 'ADJUSTMENT' ? 0 : 1}
            value={quantite}
            onChange={(e) => setQuantite(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          />
        )}
      </Field>
      <Field label="Motif">
        {(p) => (
          <Input
            {...p}
            value={raison}
            onChange={(e) => setRaison(e.target.value)}
            maxLength={255}
            placeholder="Bon de livraison, inventaire du…"
          />
        )}
      </Field>
      <p className={cn('text-sm', apres < 0 ? 'text-red-600' : 'text-muted')}>
        Stock après mouvement : <strong>{apres}</strong>
      </p>
      <div className="flex justify-end">
        <Button
          type="submit"
          loading={pending}
          disabled={apres < 0 || (type !== 'ADJUSTMENT' && quantite < 1)}
        >
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

function Historique({ variantId, onClear }: { variantId?: number; onClear: () => void }) {
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const terme = useDebounce(q, 300);
  const { data, error, loading, reload } = useApi(
    () => adminApi.movements({ variantId, type: type || undefined, q: terme || undefined, page }),
    [variantId, type, terme, page],
  );
  const commandes = usePermission('ORDER_MANAGE');
  return (
    <div>
      <FilterBar>
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Produit, SKU…"
          aria-label="Rechercher"
        />
        <Select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(0);
          }}
          aria-label="Type"
        >
          <option value="">Tous les mouvements</option>
          {Object.entries(libelleMouvement).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
        {variantId && (
          <Button variant="soft" onClick={onClear}>
            Toutes les variantes
          </Button>
        )}
      </FilterBar>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.content.length === 0 ? (
        <EmptyState titre="Aucun mouvement" />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Produit</th>
                <th>Type</th>
                <th className="text-right">Variation</th>
                <th className="text-right">Avant → après</th>
                <th>Motif</th>
                <th>Par</th>
              </tr>
            </thead>
            <tbody>
              {data?.content.map((m) => (
                <tr key={m.id}>
                  <td className="text-muted whitespace-nowrap">{dateHeure(m.createdAt)}</td>
                  <td>
                    <span className="font-medium">{m.productName}</span>
                    <span className="text-muted block text-xs">
                      {m.variantName}
                      {m.sku ? ` · ${m.sku}` : ''}
                    </span>
                  </td>
                  <td>
                    <Badge
                      ton={
                        m.type === 'IN' || m.type === 'RETURN'
                          ? 'success'
                          : m.type === 'ADJUSTMENT'
                            ? 'info'
                            : 'warning'
                      }
                    >
                      {libelleMouvement[m.type]}
                    </Badge>
                  </td>
                  <td
                    className={cn(
                      'text-right font-semibold tabular-nums',
                      m.quantity > 0 ? 'text-emerald-600' : m.quantity < 0 ? 'text-red-600' : '',
                    )}
                  >
                    {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                  </td>
                  <td className="text-muted text-right tabular-nums">
                    {m.quantityBefore} → {m.quantityAfter}
                  </td>
                  <td className="text-muted text-xs">
                    {m.orderId && m.orderNumber ? (
                      commandes ? (
                        <Link
                          to={`/admin/commandes/${m.orderId}`}
                          className="text-primary-ink hover:underline"
                        >
                          {m.orderNumber}
                        </Link>
                      ) : (
                        m.orderNumber
                      )
                    ) : (
                      m.reason
                    )}
                  </td>
                  <td className="text-muted text-xs">{m.user ?? (m.orderId ? 'Commande' : '—')}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          {data && (
            <Pagination className="mt-6" page={data.page} totalPages={data.totalPages} onChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}

export default function StockPage() {
  useTitle('Stocks');
  const [onglet, setOnglet] = useState<'etat' | 'historique'>('etat');
  const [q, setQ] = useState('');
  const [statut, setStatut] = useState('ALL');
  const [page, setPage] = useState(0);
  const [mouvement, setMouvement] = useState<StockRow | null>(null);
  const [varianteHisto, setVarianteHisto] = useState<number | undefined>();
  const terme = useDebounce(q, 300);
  const resume = useApi(() => adminApi.stockSummary(), []);
  const { data, error, loading, reload } = useApi(
    () => adminApi.stock({ q: terme || undefined, status: statut, page }),
    [terme, statut, page],
  );

  return (
    <div>
      <AdminHeader
        titre="Stocks"
        description="Stock par variante, mis à jour automatiquement par les commandes et les annulations."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          className="text-left"
          onClick={() => {
            setOnglet('etat');
            setStatut('OUT');
            setPage(0);
          }}
        >
          <StatTile
            label="En rupture"
            valeur={resume.data?.outOfStock ?? '…'}
            icon={<PackageX className="size-5" />}
            ton={resume.data?.outOfStock ? 'danger' : 'neutre'}
            detail="Voir la liste"
          />
        </button>
        <button
          type="button"
          className="text-left"
          onClick={() => {
            setOnglet('etat');
            setStatut('LOW');
            setPage(0);
          }}
        >
          <StatTile
            label="Stock faible"
            valeur={resume.data?.lowStock ?? '…'}
            icon={<AlertTriangle className="size-5" />}
            ton={resume.data?.lowStock ? 'alerte' : 'neutre'}
            detail="Sous le seuil d'alerte du produit"
          />
        </button>
      </div>
      <div className="border-line mb-5 flex gap-1 border-b" role="tablist">
        {(
          [
            ['etat', 'État des stocks', SlidersHorizontal],
            ['historique', 'Historique des mouvements', History],
          ] as const
        ).map(([id, l, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={onglet === id}
            onClick={() => setOnglet(id)}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold',
              onglet === id ? 'border-electric text-primary-ink' : 'text-muted border-transparent',
            )}
          >
            <Icon className="size-4" /> {l}
          </button>
        ))}
      </div>

      {onglet === 'historique' ? (
        <Historique variantId={varianteHisto} onClear={() => setVarianteHisto(undefined)} />
      ) : (
        <>
          <FilterBar>
            <div className="relative">
              <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder="Produit, référence, SKU…"
                className="pl-9"
                aria-label="Rechercher"
              />
            </div>
            <Select
              value={statut}
              onChange={(e) => {
                setStatut(e.target.value);
                setPage(0);
              }}
              aria-label="État"
            >
              <option value="ALL">Tous les états</option>
              <option value="LOW">Stock faible</option>
              <option value="OUT">Rupture</option>
            </Select>
          </FilterBar>
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : loading && !data ? (
            <Spinner />
          ) : data?.content.length === 0 ? (
            <EmptyState titre="Aucune variante" />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>SKU</th>
                    <th className="text-right">Stock</th>
                    <th className="text-right">Seuil</th>
                    <th>État</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.content.map((s) => (
                    <tr key={s.variantId} className={cn(!s.active && 'opacity-60')}>
                      <td>
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={s.image}
                            alt=""
                            icon={null}
                            className="size-10 shrink-0 rounded-lg"
                            imgClassName="p-1"
                          />
                          <div>
                            <span className="font-medium">{s.productName}</span>
                            <span className="text-muted block text-xs">
                              {s.reference}
                              {s.variantName !== 'Standard' ? ` · ${s.variantName}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted font-mono text-xs">{s.sku}</td>
                      <td className="text-right text-base font-bold tabular-nums">{s.quantity}</td>
                      <td className="text-muted text-right tabular-nums">{s.threshold}</td>
                      <td>
                        <Badge
                          ton={s.status === 'OUT' ? 'danger' : s.status === 'LOW' ? 'warning' : 'success'}
                        >
                          {s.status === 'OUT' ? 'Rupture' : s.status === 'LOW' ? 'Faible' : 'OK'}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="soft"
                            icon={<ArrowDownToLine className="size-3.5" />}
                            onClick={() => setMouvement(s)}
                          >
                            Mouvement
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<History className="size-3.5" />}
                            onClick={() => {
                              setVarianteHisto(s.variantId);
                              setOnglet('historique');
                            }}
                          >
                            Historique
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              {data && (
                <Pagination
                  className="mt-6"
                  page={data.page}
                  totalPages={data.totalPages}
                  onChange={setPage}
                />
              )}
            </>
          )}
        </>
      )}
      <Modal
        open={mouvement !== null}
        onClose={() => setMouvement(null)}
        title="Mouvement de stock"
        size="sm"
      >
        {mouvement && (
          <Mouvement
            key={mouvement.variantId}
            ligne={mouvement}
            onDone={() => {
              setMouvement(null);
              reload();
              resume.reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
