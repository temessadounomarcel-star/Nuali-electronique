import { cn } from '@/utils/cn';
import { analyser } from '@/utils/richText';

/** Affiche un texte saisi dans l'administration avec une mise en forme simple et sûre. */
export function RichText({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn('text-muted space-y-4 leading-relaxed break-words', className)}>
      {analyser(source).map((b, i) =>
        b.t === 'h2' ? (
          <h2 key={i} className="text-fg pt-4 text-xl font-bold first:pt-0">
            {b.texte}
          </h2>
        ) : b.t === 'h3' ? (
          <h3 key={i} className="text-fg pt-2 text-lg font-semibold">
            {b.texte}
          </h3>
        ) : b.t === 'ul' ? (
          <ul key={i} className="marker:text-primary list-disc space-y-1.5 pl-6">
            {b.items.map((x, k) => (
              <li key={k}>{x}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="whitespace-pre-line">
            {b.texte}
          </p>
        ),
      )}
    </div>
  );
}
