import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { useState } from 'react';
import { ProductImage } from '@/components/ui/media';
import { Modal } from '@/components/ui/Modal';
import type { ImageDto } from '@/types/api';
import { cn } from '@/utils/cn';

/**
 * Galerie produit : miniatures en colonne verticale à gauche de l'image principale (dès la tablette),
 * en rangée sous l'image sur téléphone ; agrandissement plein écran.
 */
export function Gallery({ images, nom, icon }: { images: ImageDto[]; nom: string; icon?: string | null }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const n = images.length;
  const courante = images[i % Math.max(n, 1)];

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col-reverse gap-3',
        n > 1 && 'sm:grid sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-4 md:grid-cols-[5.5rem_minmax(0,1fr)]',
      )}
    >
      {n > 1 && (
        // Sur tablette et plus, la colonne prend la hauteur de l'image principale et défile si besoin.
        <div className="relative min-w-0">
          <div
            className="flex scrollbar-none gap-2 overflow-x-auto sm:absolute sm:inset-0 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto"
            aria-label="Miniatures"
          >
            {images.map((img, k) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setI(k)}
                className={cn(
                  'shrink-0 overflow-hidden rounded-xl border-2 transition-colors',
                  k === i ? 'border-electric' : 'hover:border-line border-transparent',
                )}
                aria-label={`Image ${k + 1}`}
                aria-current={k === i}
              >
                <ProductImage
                  src={img.url}
                  alt=""
                  className="size-16 sm:aspect-square sm:size-auto sm:w-full"
                  imgClassName="p-1"
                />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="card relative aspect-square min-w-0 overflow-hidden">
        <ProductImage
          src={courante?.url}
          alt={courante?.alt || nom}
          icon={icon ?? null}
          eager
          className="size-full"
          imgClassName="p-6"
        />
        {n > 0 && (
          <button
            type="button"
            onClick={() => setZoom(true)}
            className="bg-card/90 absolute right-3 bottom-3 rounded-full p-2.5 shadow-sm backdrop-blur"
            aria-label="Agrandir l'image"
          >
            <ZoomIn className="size-5" />
          </button>
        )}
        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => setI((x) => (x - 1 + n) % n)}
              className="bg-card/90 absolute top-1/2 left-3 -translate-y-1/2 rounded-full p-2 shadow-sm"
              aria-label="Image précédente"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setI((x) => (x + 1) % n)}
              className="bg-card/90 absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-2 shadow-sm"
              aria-label="Image suivante"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>
      <Modal open={zoom} onClose={() => setZoom(false)} title={nom} size="xl">
        {courante && (
          <img src={courante.url} alt={courante.alt || nom} className="mx-auto max-h-[75vh] object-contain" />
        )}
      </Modal>
    </div>
  );
}
