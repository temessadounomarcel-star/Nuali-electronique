import { BadgeCheck, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { AdminHeader, FilterBar, Table, Toggle } from '@/components/admin/ui';
import { Input } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { usePermission } from '@/routes/permissions';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import { date, dateHeure, prix, tonStatut } from '@/utils/format';

function Fiche({ id }: { id: number }) {
  const { data, error, loading, reload } = useApi(() => adminApi.customer(id), [id]);
  const commandes = usePermission('ORDER_MANAGE');
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  const c = data.customer;
  return (
    <div className="space-y-5 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <p>
          <span className="text-muted block text-xs">E-mail</span>
          {c.email}{' '}
          {c.emailVerified && <BadgeCheck className="inline size-4 text-emerald-600" aria-label="Vérifié" />}
        </p>
        <p>
          <span className="text-muted block text-xs">Téléphone</span>
          {c.phone ?? '—'}
        </p>
        <p>
          <span className="text-muted block text-xs">Inscrit le</span>
          {date(c.createdAt)}
        </p>
        <p>
          <span className="text-muted block text-xs">Dernière connexion</span>
          {dateHeure(c.lastLoginAt)}
        </p>
        <p>
          <span className="text-muted block text-xs">Commandes</span>
          {c.orderCount}
        </p>
        <p>
          <span className="text-muted block text-xs">Total dépensé (hors annulations)</span>
          {prix(c.totalSpent)}
        </p>
      </div>
      {data.addresses.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">Adresses</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.addresses.map((a) => (
              <li key={a.id} className="bg-soft rounded-xl p-3 text-xs">
                <strong>{a.label}</strong> — {a.recipientName}
                <br />
                {a.line1}, {a.city} · {a.phone}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h3 className="mb-2 font-semibold">Dernières commandes</h3>
        {data.orders.length === 0 ? (
          <p className="text-muted">Aucune commande.</p>
        ) : (
          <ul className="divide-y divide-[var(--nu-line)]">
            {data.orders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2">
                {commandes ? (
                  <Link
                    to={`/admin/commandes/${o.id}`}
                    className="text-primary-ink flex-1 font-medium hover:underline"
                  >
                    {o.orderNumber}
                  </Link>
                ) : (
                  <span className="flex-1 font-medium">{o.orderNumber}</span>
                )}
                <span className="text-muted text-xs">{date(o.createdAt)}</span>
                <Badge ton={tonStatut[o.status]}>{o.statusLabel}</Badge>
                <span className="w-24 text-right font-semibold">{prix(o.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  useTitle('Clients');
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const terme = useDebounce(q, 300);
  const gerer = usePermission('CUSTOMER_MANAGE');
  const { data, error, loading, reload, setData } = useApi(
    () => adminApi.customers({ q: terme || undefined, page }),
    [terme, page],
  );
  const ouvert = Number(sp.get('id')) || null;
  const ouvrir = (id: number | null) => setSp(id ? { id: String(id) } : {});

  const basculer = async (id: number, active: boolean) => {
    try {
      const r = await adminApi.activateCustomer(id, active);
      if (data) setData({ ...data, content: data.content.map((c) => (c.id === id ? r : c)) });
      toast.success(active ? 'Compte réactivé' : 'Compte désactivé : le client est déconnecté.');
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  return (
    <div>
      <AdminHeader
        titre="Clients"
        description={data ? `${data.totalElements} compte(s) client` : undefined}
      />
      <FilterBar>
        <div className="relative">
          <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="Nom, e-mail, téléphone…"
            className="pl-9"
            aria-label="Rechercher"
          />
        </div>
      </FilterBar>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.content.length === 0 ? (
        <EmptyState titre="Aucun client" />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Téléphone</th>
                <th>Inscription</th>
                <th className="text-right">Commandes</th>
                <th className="text-right">Dépensé</th>
                <th>Compte actif</th>
              </tr>
            </thead>
            <tbody>
              {data?.content.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button
                      type="button"
                      onClick={() => ouvrir(c.id)}
                      className="hover:text-primary-ink text-left font-medium"
                    >
                      {c.firstName} {c.lastName}
                    </button>
                    <span className="text-muted block text-xs">
                      {c.email} {!c.emailVerified && '· non vérifié'}
                    </span>
                  </td>
                  <td className="text-muted">{c.phone ?? '—'}</td>
                  <td className="text-muted">{date(c.createdAt)}</td>
                  <td className="text-right tabular-nums">{c.orderCount}</td>
                  <td className="text-right font-semibold tabular-nums">{prix(c.totalSpent)}</td>
                  <td>
                    <Toggle
                      checked={c.active}
                      onChange={(v) => basculer(c.id, v)}
                      label={c.active ? 'Désactiver le compte' : 'Réactiver le compte'}
                      disabled={!gerer}
                    />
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
      <Modal open={ouvert !== null} onClose={() => ouvrir(null)} title="Fiche client" size="lg">
        {ouvert && <Fiche key={ouvert} id={ouvert} />}
      </Modal>
    </div>
  );
}
