import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '@/store/auth';
import { useFavorites } from '@/store/favorites';
import { cn } from '@/utils/cn';

/** Ajoute / retire un produit des favoris (compte client requis). */
export function FavoriteButton({
  productId,
  className,
  withLabel,
}: {
  productId: number;
  className?: string;
  withLabel?: boolean;
}) {
  const user = useAuth((s) => s.user);
  const actif = useFavorites((s) => s.ids.has(productId));
  const basculer = useFavorites((s) => s.basculer);
  const navigate = useNavigate();
  const location = useLocation();

  const clic = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || user.staff) {
      toast.info('Connectez-vous à votre compte client pour enregistrer vos favoris.');
      navigate('/connexion', { state: { from: location.pathname + location.search } });
      return;
    }
    const r = await basculer(productId);
    if (r !== undefined) toast.success(r ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
  };

  return (
    <button
      type="button"
      onClick={clic}
      aria-pressed={actif}
      aria-label={actif ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full transition-colors',
        withLabel
          ? 'border-line hover:border-primary h-12 border px-4 text-sm font-medium'
          : 'bg-card/90 size-9 shadow-sm backdrop-blur hover:scale-105',
        className,
      )}
    >
      <Heart className={cn('size-4.5', actif ? 'fill-red-500 text-red-500' : 'text-fg/70')} aria-hidden />
      {withLabel && (actif ? 'Dans vos favoris' : 'Ajouter aux favoris')}
    </button>
  );
}
