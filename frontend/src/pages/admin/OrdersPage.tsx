import { Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AdminHeader, FilterBar, Table } from '@/components/admin/ui';
import { Input } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { dateHeure, libellePaiement, prix, STATUTS, tonPaiement, tonStatut } from '@/utils/format';

export default function OrdersPage() {
  useTitle('Commandes');
  const [statut, setStatut] = useState('');
  const [q, setQ] = useState('');
  const [du, setDu] = useState('');
  const [au, setAu] = useState('');
  const [page, setPage] = useState(0);
  const terme = useDebounce(q, 300);
  const { data, error, loading, reload } = useApi(
    () =>
      adminApi.orders({
        status: statut || undefined,
        q: terme || undefined,
        from: du || undefined,
        to: au || undefined,
        page,
      }),
    [statut, terme, du, au, page],
  );
  const filtre = (set: (v: string) => void) => (v: string) => {
    set(v);
    setPage(0);
  };

  return (
    <div>
      <AdminHeader titre="Commandes" description={data ? `${data.totalElements} commande(s)` : undefined} />
      <div className="mb-4 flex scrollbar-none gap-2 overflow-x-auto">
        {[{ valeur: '', libelle: 'Toutes' }, ...STATUTS].map((s) => (
          <button
            key={s.valeur}
            type="button"
            onClick={() => filtre(setStatut)(s.valeur)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${statut === s.valeur ? 'bg-electric text-white' : 'bg-soft hover:bg-line'}`}
            aria-pressed={statut === s.valeur}
          >
            {s.libelle}
          </button>
        ))}
      </div>
      <FilterBar>
        <div className="relative">
          <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={q}
            onChange={(e) => filtre(setQ)(e.target.value)}
            placeholder="N°, client, e-mail, téléphone…"
            className="pl-9"
            aria-label="Rechercher"
          />
        </div>
        <label className="text-sm">
          <span className="text-muted mb-1 block text-xs">Du</span>
          <Input type="date" value={du} onChange={(e) => filtre(setDu)(e.target.value)} />
        </label>
        <label className="text-sm">
          <span className="text-muted mb-1 block text-xs">Au</span>
          <Input type="date" value={au} onChange={(e) => filtre(setAu)(e.target.value)} />
        </label>
      </FilterBar>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.content.length === 0 ? (
        <EmptyState titre="Aucune commande" />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Commande</th>
                <th>Client</th>
                <th>Date</th>
                <th className="text-right">Articles</th>
                <th className="text-right">Total</th>
                <th>Statut</th>
                <th>Paiement</th>
              </tr>
            </thead>
            <tbody>
              {data?.content.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      to={`/admin/commandes/${o.id}`}
                      className="text-primary-ink font-semibold hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td>
                    {o.customerName}
                    <span className="text-muted block text-xs">
                      {o.email}
                      {o.guest ? ' · invité' : ''}
                    </span>
                  </td>
                  <td className="text-muted whitespace-nowrap">{dateHeure(o.createdAt)}</td>
                  <td className="text-right tabular-nums">{o.itemCount}</td>
                  <td className="text-right font-semibold tabular-nums">{prix(o.total)}</td>
                  <td>
                    <Badge ton={tonStatut[o.status]}>{o.statusLabel}</Badge>
                  </td>
                  <td>
                    {o.paymentStatus && (
                      <Badge ton={tonPaiement[o.paymentStatus]}>{libellePaiement[o.paymentStatus]}</Badge>
                    )}
                  </td>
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
