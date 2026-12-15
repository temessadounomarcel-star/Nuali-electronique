import { ChevronRight, Package } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { meApi } from '@/services/api';
import { date, pluriel, prix, tonStatut } from '@/utils/format';

export default function OrdersPage() {
  useTitle('Mes commandes');
  const [page, setPage] = useState(0);
  const { data, error, loading, reload } = useApi(() => meApi.orders(page), [page]);
  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data || data.content.length === 0) {
    return (
      <EmptyState
        icon={<Package className="size-12" />}
        titre="Aucune commande"
        texte="Vos commandes apparaîtront ici."
        action={<ButtonLink to="/catalogue">Découvrir le catalogue</ButtonLink>}
      />
    );
  }
  return (
    <div className="space-y-3">
      {data.content.map((o) => (
        <Link
          key={o.id}
          to={`/compte/commandes/${o.id}`}
          className="card hover:border-primary/50 flex flex-wrap items-center gap-4 p-5 transition-colors"
        >
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold">{o.orderNumber}</p>
            <p className="text-muted text-sm">
              {date(o.createdAt)} · {pluriel(o.itemCount, 'article')}
            </p>
          </div>
          <Badge ton={tonStatut[o.status]}>{o.statusLabel}</Badge>
          <span className="font-semibold">{prix(o.total)}</span>
          <ChevronRight className="text-muted size-5" />
        </Link>
      ))}
      <Pagination className="mt-6" page={data.page} totalPages={data.totalPages} onChange={setPage} />
    </div>
  );
}
