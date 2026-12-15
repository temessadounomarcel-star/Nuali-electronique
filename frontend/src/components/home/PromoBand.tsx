import { Flame, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import type { ProductCard as Produit } from '@/types/api';
import { ProductRail } from './ProductRail';
import { Reveal } from './Reveal';

/** Temps restant lisible : « 2 j 05 h », « 3 h 12 min », « 8 min ». */
function restant(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const j = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (j > 0) return `${j} j ${String(h).padStart(2, '0')} h`;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
  return `${m} min`;
}

/** Bandeau sombre des promotions : compte à rebours de l'offre qui se termine le plus tôt, puis rangée de produits. */
export function PromoBand({ produits }: { produits: Produit[] }) {
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setMaintenant(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const fins = produits
    .map((p) => (p.promotion?.endsAt ? new Date(p.promotion.endsAt).getTime() : NaN))
    .filter((t) => t > maintenant);
  const fin = fins.length ? Math.min(...fins) : null;
  const remiseMax = Math.max(0, ...produits.map((p) => p.discountPercent));

  return (
    <section className="bg-ink grid-tech relative my-6 overflow-hidden py-14 text-white sm:py-20">
      <div className="bande-guinee absolute inset-x-0 top-0 h-1" aria-hidden />
      <div className="bg-rouge/30 absolute -top-32 -left-20 size-96 rounded-full blur-3xl" aria-hidden />
      <div
        className="bg-electric/30 absolute -right-24 -bottom-40 size-[28rem] rounded-full blur-3xl"
        aria-hidden
      />
      <div className="container-nu relative">
        <Reveal className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="bg-rouge mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-widest text-white uppercase">
              <Flame className="size-3.5" /> Bons plans
            </span>
            <h2 className="text-3xl font-bold sm:text-4xl">
              {remiseMax > 0 ? (
                <>
                  Jusqu'à <span className="text-gradient">-{remiseMax}%</span> sur une sélection
                </>
              ) : (
                'Les bons plans du moment'
              )}
            </h2>
            <p className="mt-2 max-w-xl text-white/70">
              Des prix qui ne dureront pas : faites-vous plaisir avant la fin du compte à rebours.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {fin && (
              <span className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm backdrop-blur">
                <Timer className="text-cyan size-4" /> Fin dans
                <strong className="font-display text-cyan text-base tabular-nums">
                  {restant(fin - maintenant)}
                </strong>
              </span>
            )}
            <ButtonLink to="/promotions">Toutes les promos</ButtonLink>
          </div>
        </Reveal>
        <ProductRail produits={produits} sombre />
      </div>
    </section>
  );
}
