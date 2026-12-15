import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/utils/cn';
import { Reveal } from './Reveal';

/** Section d'accueil : surtitre, titre accrocheur, phrase d'appel, lien « voir plus », contenu. */
export function Section({
  titre,
  sousTitre,
  surtitre,
  lien,
  children,
  className,
}: {
  titre: ReactNode;
  sousTitre?: string;
  surtitre?: string;
  lien?: { to: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('container-nu py-10 sm:py-16', className)}>
      <Reveal className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div className="max-w-2xl">
          {surtitre && (
            <span className="text-primary-ink mb-2 block text-xs font-semibold tracking-[0.2em] uppercase">
              {surtitre}
            </span>
          )}
          <h2 className="text-2xl font-bold sm:text-4xl">{titre}</h2>
          {sousTitre && <p className="text-muted mt-2 text-sm sm:text-base">{sousTitre}</p>}
        </div>
        {lien && (
          <Link
            to={lien.to}
            className="text-primary-ink group flex shrink-0 items-center gap-1 text-sm font-semibold hover:underline"
          >
            {lien.label} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </Reveal>
      {children}
    </section>
  );
}
