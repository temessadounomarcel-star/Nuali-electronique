import { Link } from 'react-router';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi } from '@/services/api';

export default function BrandsPage() {
  useTitle('Nos marques');
  const { data, error, loading, reload } = useApi(() => catalogApi.brands(), []);
  return (
    <div className="container-nu py-10">
      <h1 className="text-3xl font-bold">Nos marques</h1>
      <p className="text-muted mt-1">Les constructeurs que nous distribuons.</p>
      <div className="mt-8">
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState titre="Aucune marque pour le moment" />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.map((b) => (
              <Link key={b.id} to={`/catalogue?brand=${b.slug}`} className="card hover:border-primary/50 flex flex-col items-center gap-3 p-6 text-center transition-colors">
                <span className="flex h-14 items-center">
                  {b.logo ? (
                    <img src={b.logo} alt="" className="max-h-14 max-w-32 object-contain dark:brightness-0 dark:invert" loading="lazy" />
                  ) : (
                    <span className="font-display text-2xl font-bold">{b.name}</span>
                  )}
                </span>
                <span className="text-sm font-semibold">{b.name}</span>
                <span className="text-muted text-xs">
                  {b.productCount} produit{b.productCount > 1 ? 's' : ''}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
