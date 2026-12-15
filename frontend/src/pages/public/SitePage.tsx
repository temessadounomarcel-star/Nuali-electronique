import { ChevronRight, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { RichText } from '@/components/ui/RichText';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi } from '@/services/api';
import { probleme } from '@/services/http';
import { useSettings } from '@/store/settings';
import { cn } from '@/utils/cn';
import { date } from '@/utils/format';
import { PAGES_SITE } from '@/utils/sitePages';

/** Coordonnées de la boutique (Paramètres), affichées sur les pages Contact et Nos magasins. */
function Coordonnees() {
  const s = useSettings((x) => x.settings);
  const lignes = [
    s?.contactAddress && { icon: MapPin, l: 'Adresse', v: s.contactAddress },
    s?.contactPhone && {
      icon: Phone,
      l: 'Téléphone',
      v: s.contactPhone,
      href: `tel:${s.contactPhone.replace(/\s+/g, '')}`,
    },
    s?.contactEmail && { icon: Mail, l: 'E-mail', v: s.contactEmail, href: `mailto:${s.contactEmail}` },
    s?.openingHours && { icon: Clock, l: 'Horaires', v: s.openingHours },
  ].filter(Boolean) as { icon: typeof MapPin; l: string; v: string; href?: string }[];
  if (lignes.length === 0) return null;
  return (
    <ul className="card grid gap-4 p-5 sm:grid-cols-2">
      {lignes.map(({ icon: Icon, l, v, href }) => (
        <li key={l} className="flex gap-3">
          <span className="bg-electric/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Icon className="size-5" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="text-muted block text-xs">{l}</span>
            {href ? (
              <a href={href} className="hover:text-primary-ink font-medium break-words">
                {v}
              </a>
            ) : (
              <span className="font-medium break-words whitespace-pre-line">{v}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function SitePage({ slug }: { slug: string }) {
  const { data, error, loading, reload } = useApi(() => catalogApi.page(slug), [slug]);
  useTitle(data?.title ?? '');

  if (error) {
    if (probleme(error).status === 404) {
      return <EmptyState titre="Page introuvable" texte="Cette page n'existe pas ou a été retirée." />;
    }
    return <ErrorState error={error} onRetry={reload} />;
  }
  return (
    <div className="container-nu py-8">
      <nav aria-label="Fil d'Ariane" className="text-muted mb-6 flex items-center gap-1 text-sm">
        <Link to="/" className="hover:text-fg">
          Accueil
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-fg">{data?.title ?? '…'}</span>
      </nav>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_16rem]">
        <article className="min-w-0 space-y-6">
          {loading || !data ? (
            <>
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-64" />
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold">{data.title}</h1>
              {(slug === 'contact' || slug === 'nos-magasins') && <Coordonnees />}
              <RichText source={data.content} className="max-w-3xl" />
              <p className="text-muted text-xs">Mis à jour le {date(data.updatedAt)}</p>
            </>
          )}
        </article>
        <aside className="lg:pt-14">
          <nav aria-label="Informations" className="card p-2">
            {PAGES_SITE.map((p) => (
              <Link
                key={p.slug}
                to={`/${p.slug}`}
                aria-current={p.slug === slug ? 'page' : undefined}
                className={cn(
                  'block rounded-xl px-3 py-2.5 text-sm',
                  p.slug === slug ? 'bg-electric/10 text-primary-ink font-semibold' : 'hover:bg-soft',
                )}
              >
                {p.lien}
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </div>
  );
}
