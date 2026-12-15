import { Search } from 'lucide-react';
import { useState } from 'react';
import { AdminHeader, FilterBar, Table } from '@/components/admin/ui';
import { Input } from '@/components/ui/Field';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { dateHeure } from '@/utils/format';

export default function AuditPage() {
  useTitle("Journal d'audit");
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const terme = useDebounce(q, 300);
  const { data, error, loading, reload } = useApi(
    () => adminApi.audit({ q: terme || undefined, page }),
    [terme, page],
  );
  return (
    <div>
      <AdminHeader
        titre="Journal d'audit"
        description="Actions sensibles : connexions de l'équipe, modifications du catalogue, des stocks, des commandes et des droits."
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
            placeholder="Action, utilisateur, détail…"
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
        <EmptyState titre="Aucune entrée" />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Utilisateur</th>
                <th>Action</th>
                <th>Élément</th>
                <th>Détails</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {data?.content.map((a) => (
                <tr key={a.id}>
                  <td className="text-muted whitespace-nowrap">{dateHeure(a.createdAt)}</td>
                  <td>{a.userEmail ?? '—'}</td>
                  <td className="font-mono text-xs font-semibold">{a.action}</td>
                  <td className="text-muted text-xs">
                    {a.entityType ? `${a.entityType}${a.entityId ? ` #${a.entityId}` : ''}` : '—'}
                  </td>
                  <td className="text-muted max-w-sm truncate text-xs" title={a.details ?? undefined}>
                    {a.details}
                  </td>
                  <td className="text-muted font-mono text-xs">{a.ip}</td>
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
