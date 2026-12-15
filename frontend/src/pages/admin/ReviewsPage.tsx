import { BadgeCheck, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, FilterBar, IconAction } from '@/components/admin/ui';
import { Rating } from '@/components/product/Rating';
import { useConfirm } from '@/components/ui/confirm';
import { Select } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import type { ReviewStatus } from '@/types/api';
import { dateHeure } from '@/utils/format';

export default function ReviewsPage() {
  useTitle('Avis clients');
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(0);
  const { data, error, loading, reload } = useApi(
    () => adminApi.reviews({ status: statut || undefined, page }),
    [statut, page],
  );
  const confirmer = useConfirm();

  const changer = async (id: number, s: ReviewStatus) => {
    try {
      await adminApi.reviewStatus(id, s);
      toast.success(s === 'HIDDEN' ? 'Avis masqué' : 'Avis publié');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  const supprimer = async (id: number) => {
    if (
      !(await confirmer({
        titre: "Supprimer l'avis ?",
        message: 'Cette action est définitive.',
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteReview(id);
      toast.success('Avis supprimé');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  return (
    <div>
      <AdminHeader
        titre="Avis clients"
        description="Modération : les avis sont publiés immédiatement et peuvent être masqués."
      />
      <FilterBar>
        <Select
          value={statut}
          onChange={(e) => {
            setStatut(e.target.value);
            setPage(0);
          }}
          aria-label="Statut"
        >
          <option value="">Tous les avis</option>
          <option value="PUBLISHED">Publiés</option>
          <option value="HIDDEN">Masqués</option>
        </Select>
      </FilterBar>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.content.length === 0 ? (
        <EmptyState titre="Aucun avis" />
      ) : (
        <>
          <ul className="space-y-3">
            {data?.content.map((r) => (
              <li key={r.id} className="card flex gap-4 p-5">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Rating value={r.rating} />
                    {r.title && <span className="font-semibold">{r.title}</span>}
                    <Badge ton={r.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                      {r.status === 'PUBLISHED' ? 'Publié' : 'Masqué'}
                    </Badge>
                  </div>
                  {r.comment && <p className="text-muted text-sm whitespace-pre-line">{r.comment}</p>}
                  <p className="text-muted text-xs">
                    <a
                      href={`/produit/${r.productSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-ink hover:underline"
                    >
                      {r.productName}
                    </a>{' '}
                    · {r.author} ({r.email}) · {dateHeure(r.createdAt)}
                    {r.verifiedPurchase && (
                      <span className="ml-2 inline-flex items-center gap-1 text-emerald-600">
                        <BadgeCheck className="size-3.5" /> Achat vérifié
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  {r.status === 'PUBLISHED' ? (
                    <IconAction label="Masquer" onClick={() => changer(r.id, 'HIDDEN')}>
                      <EyeOff className="size-4" />
                    </IconAction>
                  ) : (
                    <IconAction label="Publier" onClick={() => changer(r.id, 'PUBLISHED')}>
                      <Eye className="size-4" />
                    </IconAction>
                  )}
                  <IconAction label="Supprimer" danger onClick={() => supprimer(r.id)}>
                    <Trash2 className="size-4" />
                  </IconAction>
                </div>
              </li>
            ))}
          </ul>
          {data && (
            <Pagination className="mt-6" page={data.page} totalPages={data.totalPages} onChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}
