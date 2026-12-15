import { Heart } from 'lucide-react';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductGrid';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { meApi } from '@/services/api';
import { useFavorites } from '@/store/favorites';

export default function FavoritesPage() {
  useTitle('Mes favoris');
  const ids = useFavorites((s) => s.ids);
  const { data, error, loading, reload } = useApi(() => meApi.favorites(), []);
  // Un favori retiré depuis une carte disparaît immédiatement de la liste.
  const liste = data?.filter((p) => ids.has(p.id)) ?? [];

  if (loading && !data) return <ProductGridSkeleton n={4} />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (liste.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="size-12" />}
        titre="Aucun favori"
        texte="Cliquez sur le cœur d'un produit pour le retrouver ici."
        action={<ButtonLink to="/catalogue">Parcourir le catalogue</ButtonLink>}
      />
    );
  }
  return <ProductGrid produits={liste} className="md:grid-cols-2 xl:grid-cols-3" />;
}
