import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils/cn';
import { IconeCategorie } from './icons';

/**
 * Image produit avec repli élégant : sans photo (ou en cas d'erreur de chargement), un visuel neutre
 * avec l'icône de la catégorie est affiché à la place.
 */
export function ProductImage({
  src,
  alt,
  icon,
  className,
  imgClassName,
  eager,
}: {
  src?: string | null;
  alt: string;
  icon?: string | null;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}) {
  const [erreur, setErreur] = useState(false);
  return (
    <div className={cn('bg-soft relative shrink-0 overflow-hidden', className)}>
      {src && !erreur ? (
        <img
          src={src}
          alt={alt}
          width={800}
          height={800}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setErreur(true)}
          className={cn(
            'absolute inset-0 size-full max-h-full max-w-full object-contain object-center p-3 mix-blend-multiply dark:mix-blend-normal',
            imgClassName,
          )}
        />
      ) : (
        <div
          className="from-soft to-card text-muted/50 flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br"
          role="img"
          aria-label={alt}
        >
          {icon !== undefined ? (
            <IconeCategorie nom={icon} className="size-1/4 min-h-8 min-w-8" />
          ) : (
            <ImageOff className="size-8" aria-hidden />
          )}
        </div>
      )}
    </div>
  );
}
