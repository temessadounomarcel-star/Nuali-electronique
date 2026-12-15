import { Eye, Pencil } from 'lucide-react';
import { useState } from 'react';
import { AdminHeader, Card } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { RichText } from '@/components/ui/RichText';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import type { SitePage } from '@/types/api';
import { cn } from '@/utils/cn';
import { date } from '@/utils/format';

const AIDE = [
  ['## Titre', 'titre de section'],
  ['### Sous-titre', 'titre secondaire'],
  ['- élément', 'liste à puces'],
  ['(ligne vide)', 'nouveau paragraphe'],
] as const;

function Editeur({
  page,
  onSaved,
  onDirty,
}: {
  page: SitePage;
  onSaved: (p: SitePage) => void;
  onDirty: (sale: boolean) => void;
}) {
  const [titre, setTitre] = useState(page.title);
  const [contenu, setContenu] = useState(page.content);
  const [apercu, setApercu] = useState(false);
  const { pending, run } = useAction();
  const modifie = titre !== page.title || contenu !== page.content;
  const maj = (t: string, c: string) => {
    onDirty(t !== page.title || c !== page.content);
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(
      () => adminApi.saveSitePage(page.slug, { title: titre.trim(), content: contenu }),
      'Page enregistrée',
    );
    if (r) {
      onDirty(false);
      onSaved(r);
    }
  };

  return (
    <form onSubmit={enregistrer} className="space-y-4">
      <Card
        titre={page.title}
        actions={
          <a
            href={`/${page.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-primary-ink text-sm font-medium hover:underline"
          >
            Voir la page
          </a>
        }
      >
        <div className="space-y-4">
          <Field label="Titre" required>
            {(p) => (
              <Input
                {...p}
                value={titre}
                maxLength={120}
                onChange={(e) => {
                  setTitre(e.target.value);
                  maj(e.target.value, contenu);
                }}
              />
            )}
          </Field>
          <div className="flex gap-1 rounded-xl bg-[var(--nu-soft)] p-1 lg:hidden" role="tablist">
            {[
              { v: false, l: 'Modifier', i: Pencil },
              { v: true, l: 'Aperçu', i: Eye },
            ].map(({ v, l, i: Icon }) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={apercu === v}
                onClick={() => setApercu(v)}
                className={cn(
                  'flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium',
                  apercu === v ? 'bg-card shadow-sm' : 'text-muted',
                )}
              >
                <Icon className="size-4" /> {l}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={cn('min-w-0', apercu && 'hidden lg:block')}>
              <Field label="Contenu">
                {(p) => (
                  <Textarea
                    {...p}
                    rows={22}
                    value={contenu}
                    maxLength={100000}
                    className="font-mono text-sm"
                    onChange={(e) => {
                      setContenu(e.target.value);
                      maj(titre, e.target.value);
                    }}
                  />
                )}
              </Field>
              <ul className="text-muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {AIDE.map(([code, sens]) => (
                  <li key={code}>
                    <code className="text-fg bg-soft rounded px-1">{code}</code> {sens}
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn('min-w-0', !apercu && 'hidden lg:block')}>
              <p className="mb-1.5 text-sm font-medium">Aperçu</p>
              <div className="border-line max-h-[34rem] overflow-y-auto rounded-xl border p-4">
                <h1 className="mb-4 text-2xl font-bold">{titre || 'Sans titre'}</h1>
                <RichText source={contenu} />
              </div>
            </div>
          </div>
        </div>
      </Card>
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted text-xs">Dernière modification : {date(page.updatedAt)}</p>
        <Button type="submit" loading={pending} disabled={!modifie || !titre.trim()}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function SitePagesPage() {
  useTitle('Pages du site');
  const { data, error, loading, reload, setData } = useApi(() => adminApi.sitePages(), []);
  const [slug, setSlug] = useState<string>();
  const [sale, setSale] = useState(false);
  const confirmer = useConfirm();
  const courante = data?.find((p) => p.slug === slug) ?? data?.[0];

  const choisir = async (s: string) => {
    if (s === courante?.slug) return;
    if (
      sale &&
      !(await confirmer({
        titre: 'Abandonner les modifications ?',
        message: 'Les changements non enregistrés de cette page seront perdus.',
        danger: true,
        confirmer: 'Abandonner',
      }))
    )
      return;
    setSale(false);
    setSlug(s);
  };

  return (
    <div>
      <AdminHeader
        titre="Pages du site"
        description="Textes des pages d'information (pied de page). Réservé au super administrateur."
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading || !data || !courante ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[14rem_1fr]">
          <nav aria-label="Pages" className="card flex gap-1 overflow-x-auto p-2 xl:flex-col xl:self-start">
            {data.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => void choisir(p.slug)}
                aria-current={p.slug === courante.slug ? 'page' : undefined}
                className={cn(
                  'shrink-0 rounded-xl px-3 py-2.5 text-left text-sm',
                  p.slug === courante.slug
                    ? 'bg-electric/10 text-primary-ink font-semibold'
                    : 'hover:bg-soft',
                )}
              >
                {p.title}
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            <Editeur
              key={`${courante.slug}-${courante.updatedAt}`}
              page={courante}
              onDirty={setSale}
              onSaved={(p) => setData(data.map((x) => (x.slug === p.slug ? p : x)))}
            />
          </div>
        </div>
      )}
    </div>
  );
}
