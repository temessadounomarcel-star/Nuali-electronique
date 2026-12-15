import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Cpu, Headphones, Smartphone, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal } from './Reveal';
import { IconeCategorie } from '@/components/ui/icons';
import type { BannerDto } from '@/types/api';
import { cn } from '@/utils/cn';

/** Lien interne (/…) via le routeur, lien externe dans un nouvel onglet. */
function LienBanniere({ b }: { b: BannerDto }) {
  if (!b.linkUrl) return null;
  const label = b.linkLabel || 'Voir le produit';
  if (b.linkUrl.startsWith('/')) {
    return (
      <ButtonLink
        to={b.linkUrl}
        size="lg"
        icon={
          <ArrowRight className="size-5 transition-transform duration-300 group-hover/cta:translate-x-1.5" />
        }
        className="group/cta bg-electric hover:bg-electric-dark h-13 flex-row-reverse px-7 text-base shadow-[0_10px_30px_-8px_rgba(0,128,79,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-8px_rgba(0,128,79,0.9)]"
      >
        {label}
      </ButtonLink>
    );
  }
  return (
    <a
      href={b.linkUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-electric hover:bg-electric-dark inline-flex h-12 items-center gap-2 rounded-xl px-6 font-medium text-white"
    >
      {label} <ArrowRight className="size-4" />
    </a>
  );
}

/** Durée d'affichage d'une bannière (la barre de progression fait avancer le diaporama). */
const DUREE = 6500;

/** Bannière d'accueil : diaporama des bannières de l'administration, ou présentation de la boutique s'il n'y en a pas. */
export function Hero({ banners }: { banners: BannerDto[] }) {
  const [i, setI] = useState(0);
  const [sens, setSens] = useState<1 | -1>(1);
  const [pause, setPause] = useState(false);
  const glisse = useRef(false);
  const n = banners.length;

  if (n === 0) {
    return (
      <section className="bg-ink grid-tech relative overflow-hidden text-white">
        <div
          className="bg-rouge/25 absolute -top-40 -right-20 size-[32rem] rounded-full blur-3xl"
          aria-hidden
        />
        <div
          className="bg-cyan/20 absolute -bottom-48 -left-24 size-[28rem] rounded-full blur-3xl"
          aria-hidden
        />
        <div className="container-nu relative grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2">
          <div>
            <span className="text-cyan mb-4 inline-block rounded-full border border-white/15 px-3 py-1 text-xs font-semibold tracking-widest uppercase">
              High-tech &amp; accessoires
            </span>
            <h1 className="text-4xl leading-[1.05] font-bold sm:text-6xl">
              La technologie qui vous <span className="text-gradient">ressemble</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/70">
              Ordinateurs, smartphones, audio, câbles et objets connectés. Livraison rapide, paiement à la
              livraison.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/catalogue" size="lg">
                Explorer le catalogue
              </ButtonLink>
              <ButtonLink
                to="/promotions"
                size="lg"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:text-white"
              >
                Voir les promotions
              </ButtonLink>
            </div>
          </div>
          <div className="relative hidden h-80 lg:block" aria-hidden>
            {[
              { Icon: Smartphone, c: 'left-10 top-4', d: 0 },
              { Icon: Cpu, c: 'right-8 top-20', d: 0.6 },
              { Icon: Headphones, c: 'left-1/3 bottom-0', d: 1.2 },
            ].map(({ Icon, c, d }) => (
              <motion.div
                key={c}
                className={cn('absolute rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur', c)}
                animate={{ y: [0, -14, 0] }}
                transition={{ duration: 6, repeat: Infinity, delay: d, ease: 'easeInOut' }}
              >
                <Icon className="text-cyan size-16" strokeWidth={1.2} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const b = banners[i % n];
  const aller = (k: number, d: 1 | -1) => {
    setSens(d);
    setI(((k % n) + n) % n);
  };
  const suivante = () => aller(i + 1, 1);
  const precedente = () => aller(i - 1, -1);
  const interne = b.linkUrl?.startsWith('/') ?? false;

  return (
    <section
      className="bg-ink relative isolate overflow-hidden text-white"
      aria-roledescription="carrousel"
      aria-label="Bannières"
      onMouseEnter={() => setPause(true)}
      onMouseLeave={() => setPause(false)}
      onFocus={() => setPause(true)}
      onBlur={() => setPause(false)}
    >
      <motion.div
        className="grid touch-pan-y"
        drag={n > 1 ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragStart={() => {
          glisse.current = true;
        }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -60 || info.velocity.x < -400) suivante();
          else if (info.offset.x > 60 || info.velocity.x > 400) precedente();
          setTimeout(() => {
            glisse.current = false;
          }, 0);
        }}
        onClickCapture={(e) => {
          if (glisse.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        <AnimatePresence initial={false} custom={sens}>
          <motion.div
            key={b.id}
            custom={sens}
            variants={{
              entree: (d: number) => ({ opacity: 0, x: d * 60 }),
              visible: { opacity: 1, x: 0 },
              sortie: (d: number) => ({ opacity: 0, x: d * -60 }),
            }}
            initial="entree"
            animate="visible"
            exit="sortie"
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative [grid-area:1/1]"
          >
            {b.image && (
              <motion.img
                src={b.image}
                alt=""
                draggable={false}
                initial={{ scale: 1.12 }}
                animate={{ scale: 1 }}
                transition={{ duration: DUREE / 1000 + 1, ease: 'easeOut' }}
                className="absolute inset-0 size-full object-cover object-right opacity-80 sm:opacity-90"
              />
            )}
            <div
              className="from-ink via-ink/75 sm:via-ink/55 absolute inset-0 bg-gradient-to-r to-transparent"
              aria-hidden
            />
            <div
              className="from-ink/70 absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t to-transparent"
              aria-hidden
            />

            {/* Toute la bannière mène au produit. */}
            {b.linkUrl &&
              (interne ? (
                <Link to={b.linkUrl} className="absolute inset-0 z-10" aria-label={b.title} tabIndex={-1} />
              ) : (
                <a
                  href={b.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute inset-0 z-10"
                  aria-label={b.title}
                  tabIndex={-1}
                />
              ))}

            <motion.div
              className="container-nu pointer-events-none relative z-20 flex min-h-[24rem] flex-col justify-center py-16 sm:min-h-[30rem]"
              initial="cache"
              animate="vu"
              variants={{ vu: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } }}
            >
              <motion.span
                variants={TEXTE}
                className="bg-jaune text-ink mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-widest uppercase"
              >
                <Sparkles className="size-3.5" aria-hidden /> À la une
              </motion.span>
              <motion.h1
                variants={TEXTE}
                className="max-w-2xl text-4xl leading-[1.05] font-bold drop-shadow-sm sm:text-6xl"
              >
                {b.title}
              </motion.h1>
              {b.subtitle && (
                <motion.p variants={TEXTE} className="mt-4 max-w-xl text-lg text-white/80 sm:text-xl">
                  {b.subtitle}
                </motion.p>
              )}
              {b.linkUrl && (
                <motion.div variants={TEXTE} className="pointer-events-auto mt-8 w-fit">
                  <LienBanniere b={b} />
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {n > 1 && (
        <>
          <button
            type="button"
            onClick={precedente}
            className="absolute top-1/2 left-3 z-30 hidden -translate-y-1/2 rounded-full bg-black/35 p-2.5 ring-1 ring-white/20 backdrop-blur transition hover:scale-110 hover:bg-black/55 sm:block"
            aria-label="Bannière précédente"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={suivante}
            className="absolute top-1/2 right-3 z-30 hidden -translate-y-1/2 rounded-full bg-black/35 p-2.5 ring-1 ring-white/20 backdrop-blur transition hover:scale-110 hover:bg-black/55 sm:block"
            aria-label="Bannière suivante"
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 gap-2">
            {banners.map((x, k) => (
              <button
                key={x.id}
                type="button"
                onClick={() => aller(k, k > i ? 1 : -1)}
                className={cn(
                  'relative h-1.5 overflow-hidden rounded-full bg-white/30 transition-all duration-500',
                  k === i ? 'w-10' : 'w-3 hover:bg-white/60',
                )}
                aria-label={`Bannière ${k + 1}`}
                aria-current={k === i}
              >
                {k === i && (
                  <span
                    key={i}
                    className="bg-jaune absolute inset-0 origin-left"
                    style={{
                      animation: `progression ${DUREE}ms linear forwards`,
                      animationPlayState: pause ? 'paused' : 'running',
                    }}
                    onAnimationEnd={suivante}
                  />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

const TEXTE = {
  cache: { opacity: 0, y: 24, filter: 'blur(6px)' },
  vu: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
} as const;

export function CategoryTiles({
  categories,
}: {
  categories: {
    id: number;
    name: string;
    slug: string;
    icon: string | null;
    image: string | null;
    productCount: number;
  }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {categories.map((c, k) => (
        <Reveal key={c.id} delai={Math.min(k, 9) * 0.05}>
          <Link
            to={`/categorie/${c.slug}`}
            className="card group hover:border-primary/50 hover:shadow-card relative flex h-full flex-col justify-between overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1"
          >
            {c.image ? (
              <img
                src={c.image}
                alt=""
                className="absolute inset-0 size-full object-cover opacity-15 transition-all duration-700 group-hover:scale-110 group-hover:opacity-25"
                loading="lazy"
              />
            ) : null}
            <span className="bg-electric/10 text-primary-ink group-hover:bg-electric relative mb-6 flex size-12 items-center justify-center rounded-2xl transition-colors group-hover:text-white">
              <IconeCategorie nom={c.icon} className="size-6" />
            </span>
            <span className="relative">
              <span className="block font-semibold">{c.name}</span>
              <span className="text-muted text-xs">
                {c.productCount} produit{c.productCount > 1 ? 's' : ''}
              </span>
            </span>
            <ArrowRight className="text-primary absolute top-5 right-5 size-4 -translate-x-2 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
          </Link>
        </Reveal>
      ))}
    </div>
  );
}
