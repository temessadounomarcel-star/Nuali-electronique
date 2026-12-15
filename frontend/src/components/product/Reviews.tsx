import { BadgeCheck, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { EmptyState, Spinner } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/Pagination';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { catalogApi, meApi } from '@/services/api';
import { useAuth } from '@/store/auth';
import { cn } from '@/utils/cn';
import { date } from '@/utils/format';
import { Rating } from './Rating';

function FormulaireAvis({ productId, onDone }: { productId: number; onDone: () => void }) {
  const mien = useApi(() => meApi.myReview(productId), [productId]);
  const [note, setNote] = useState(0);
  const [titre, setTitre] = useState('');
  const [texte, setTexte] = useState('');
  const [init, setInit] = useState(false);
  const { pending, run } = useAction();

  if (mien.loading) return <Spinner />;
  if (mien.data && !init) {
    setNote(mien.data.rating);
    setTitre(mien.data.title ?? '');
    setTexte(mien.data.comment ?? '');
    setInit(true);
  }

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (note < 1) return;
    const r = await run(
      () =>
        meApi.postReview({ productId, rating: note, title: titre || undefined, comment: texte || undefined }),
      'Merci pour votre avis !',
    );
    if (r) {
      mien.reload();
      onDone();
    }
  };
  const supprimer = async () => {
    await run(() => meApi.deleteReview(productId), 'Avis supprimé');
    setNote(0);
    setTitre('');
    setTexte('');
    mien.reload();
    onDone();
  };

  return (
    <form onSubmit={envoyer} className="card space-y-4 p-5">
      <h3 className="font-semibold">{mien.data ? 'Modifier votre avis' : 'Donner votre avis'}</h3>
      <div className="flex gap-1" role="radiogroup" aria-label="Note">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={note === i}
            aria-label={`${i} étoile${i > 1 ? 's' : ''}`}
            onClick={() => setNote(i)}
          >
            <Star
              className={cn(
                'size-7 transition-colors',
                i <= note ? 'fill-amber-400 text-amber-400' : 'text-muted/40 hover:text-amber-300',
              )}
            />
          </button>
        ))}
      </div>
      <Field label="Titre">
        {(p) => <Input {...p} value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={120} />}
      </Field>
      <Field label="Commentaire">
        {(p) => <Textarea {...p} value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={2000} />}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" loading={pending} disabled={note < 1}>
          Publier
        </Button>
        {mien.data && (
          <Button variant="ghost" onClick={supprimer} disabled={pending}>
            Supprimer mon avis
          </Button>
        )}
      </div>
    </form>
  );
}

export function Reviews({ slug, productId }: { slug: string; productId: number }) {
  const [page, setPage] = useState(0);
  const [v, setV] = useState(0);
  const user = useAuth((s) => s.user);
  const resume = useApi(() => catalogApi.reviewSummary(slug), [slug, v]);
  const avis = useApi(() => catalogApi.reviews(slug, page), [slug, page, v]);

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <div className="space-y-5">
        {resume.data && (
          <div className="card p-5">
            <p className="font-display text-4xl font-bold">
              {resume.data.average != null ? Number(resume.data.average).toFixed(1) : '–'}
            </p>
            <Rating value={resume.data.average} size="md" />
            <p className="text-muted mt-1 text-sm">{resume.data.count} avis</p>
            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = resume.data!.distribution[n - 1] ?? 0;
                const pc = resume.data!.count ? (c / resume.data!.count) * 100 : 0;
                return (
                  <div key={n} className="flex items-center gap-2 text-xs">
                    <span className="w-3">{n}</span>
                    <div className="bg-soft h-2 flex-1 overflow-hidden rounded-full">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${pc}%` }} />
                    </div>
                    <span className="text-muted w-6 text-right">{c}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {user && !user.staff ? (
          <FormulaireAvis productId={productId} onDone={() => setV((x) => x + 1)} />
        ) : !user ? (
          <p className="text-muted text-sm">
            <Link to="/connexion" className="text-primary-ink font-medium hover:underline">
              Connectez-vous
            </Link>{' '}
            pour donner votre avis.
          </p>
        ) : null}
      </div>
      <div>
        {avis.data && avis.data.content.length === 0 ? (
          <EmptyState
            titre="Aucun avis pour le moment"
            texte="Soyez le premier à partager votre expérience."
            icon={<Star className="size-10" />}
          />
        ) : (
          <ul className="space-y-4">
            {avis.data?.content.map((a) => (
              <li key={a.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Rating value={a.rating} />
                  {a.title && <span className="font-semibold">{a.title}</span>}
                </div>
                {a.comment && <p className="text-muted mt-2 text-sm whitespace-pre-line">{a.comment}</p>}
                <p className="text-muted mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {a.author} · {date(a.createdAt)}
                  {a.verifiedPurchase && (
                    <span className="flex items-center gap-1 text-emerald-600">
                      <BadgeCheck className="size-3.5" /> Achat vérifié
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        )}
        {avis.data && (
          <Pagination
            className="mt-6"
            page={avis.data.page}
            totalPages={avis.data.totalPages}
            onChange={setPage}
          />
        )}
      </div>
    </div>
  );
}
