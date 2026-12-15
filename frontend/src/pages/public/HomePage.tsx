import { MotionConfig } from 'framer-motion';
import {
  Award,
  Banknote,
  Headset,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router';
import { CategoryTiles, Hero } from '@/components/home/Hero';
import { Marquee } from '@/components/home/Marquee';
import { ProductRail } from '@/components/home/ProductRail';
import { PromoBand } from '@/components/home/PromoBand';
import { Reveal } from '@/components/home/Reveal';
import { Section } from '@/components/home/Section';
import { Showcase, type Collection } from '@/components/home/Showcase';
import { ProductGridSkeleton } from '@/components/product/ProductGrid';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi } from '@/services/api';
import { useSettings } from '@/store/settings';
import { prix } from '@/utils/format';

/** Bandeau défilant des engagements de la boutique, juste sous la bannière. */
function Engagements() {
  const seuil = useSettings((s) => s.settings?.freeShippingThreshold);
  const items = [
    { icon: Truck, t: seuil ? `Livraison offerte dès ${prix(seuil)}` : 'Livraison rapide partout' },
    { icon: Banknote, t: 'Vous payez à la livraison' },
    { icon: ShieldCheck, t: 'Produits authentiques et garantis' },
    { icon: Headset, t: 'Des conseillers à votre écoute' },
    { icon: RotateCcw, t: 'Suivi de commande en temps réel' },
  ];
  return (
    <div className="border-line bg-card border-b">
      <Marquee className="py-3.5">
        {items.map(({ icon: Icon, t }) => (
          <span key={t} className="flex items-center gap-2 px-8 text-sm font-medium whitespace-nowrap">
            <Icon className="text-primary size-4.5" /> {t}
          </span>
        ))}
      </Marquee>
    </div>
  );
}

export default function HomePage() {
  useTitle('');
  const { data, error, loading, reload } = useApi(() => catalogApi.home(), []);

  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) {
    return (
      <>
        <Skeleton className="h-[26rem] rounded-none" />
        <div className="container-nu py-12">
          <ProductGridSkeleton />
        </div>
      </>
    );
  }
  if (!data) return null;

  // Collections de la vitrine, dans l'ordre d'importance ; les vides sont masquées.
  const collections = (
    [
      {
        id: 'populaires',
        label: 'Populaires',
        icon: Star,
        accroche: 'Les coups de cœur de notre équipe, testés et approuvés.',
        produits: data.featured,
        lien: '/catalogue?sort=popular',
      },
      {
        id: 'ventes',
        label: 'Meilleures ventes',
        icon: Award,
        accroche: 'Ils font l’unanimité : les produits les plus commandés par nos clients.',
        produits: data.bestSellers,
        lien: '/catalogue?sort=popular',
      },
      {
        id: 'nouveautes',
        label: 'Nouveautés',
        icon: Sparkles,
        accroche: 'À peine sortis de leur boîte : les dernières innovations high-tech.',
        produits: data.newest,
        lien: '/catalogue?sort=newest',
      },
    ] satisfies Collection[]
  ).filter((c) => c.produits.length > 0);
  const vide = collections.length === 0 && data.promotions.length === 0;

  return (
    <MotionConfig reducedMotion="user">
      <Hero banners={data.banners} />
      <Engagements />

      {data.categories.length > 0 && (
        <Section
          surtitre="Nos univers"
          titre="Tout l’univers high-tech, au même endroit"
          sousTitre="Du PC portable au câble USB-C : choisissez votre univers et trouvez exactement ce qu’il vous faut."
        >
          <CategoryTiles categories={data.categories} />
        </Section>
      )}

      {collections.length > 0 && (
        <Section
          surtitre="La vitrine"
          titre={
            <>
              Nos produits, <span className="text-gradient-clair">soigneusement choisis</span>
            </>
          }
          sousTitre="Parcourez nos sélections, filtrez par catégorie et triez à votre façon."
        >
          <Showcase collections={collections} />
        </Section>
      )}

      {data.promotions.length > 0 && <PromoBand produits={data.promotions} />}

      {data.newest.length > 4 && (
        <Section
          surtitre="Fraîchement arrivés"
          titre="Soyez parmi les premiers"
          sousTitre="Les nouveautés de la semaine, prêtes à être livrées chez vous."
          lien={{ to: '/catalogue?sort=newest', label: 'Toutes les nouveautés' }}
        >
          <ProductRail produits={data.newest} />
        </Section>
      )}

      {vide && (
        <Section titre="Catalogue en préparation">
          <p className="text-muted">Les premiers produits arrivent très bientôt. Revenez nous voir !</p>
        </Section>
      )}

      {data.brands.length > 0 && (
        <Section
          surtitre="Marques partenaires"
          titre="Les plus grandes marques, au juste prix"
          lien={{ to: '/marques', label: 'Toutes les marques' }}
        >
          <Marquee>
            {data.brands.map((b) => (
              <Link
                key={b.id}
                to={`/catalogue?brand=${b.slug}`}
                className="card hover:border-primary/50 mx-2 flex h-20 w-40 items-center justify-center p-4 grayscale transition hover:grayscale-0 sm:w-48"
                title={b.name}
              >
                {b.logo ? (
                  <img
                    src={b.logo}
                    alt={b.name}
                    className="max-h-10 max-w-full object-contain dark:brightness-0 dark:invert"
                    loading="lazy"
                  />
                ) : (
                  <span className="font-display text-muted text-lg font-bold tracking-wide">{b.name}</span>
                )}
              </Link>
            ))}
          </Marquee>
        </Section>
      )}

      <section className="container-nu pt-6 pb-4">
        <Reveal className="from-electric to-electric-dark relative overflow-hidden rounded-3xl bg-gradient-to-br p-8 text-white sm:p-12">
          <div className="grid-tech absolute inset-0 opacity-40" aria-hidden />
          <div className="bg-cyan/30 absolute -top-24 -right-16 size-72 rounded-full blur-3xl" aria-hidden />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold sm:text-3xl">Un doute, une question ? On vous conseille.</h2>
              <p className="mt-2 text-white/80">
                Compatibilité, choix du bon modèle, suivi de commande : notre équipe vous répond rapidement.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink
                to="/contact"
                size="lg"
                variant="dark"
                icon={<MessageCircle className="size-5" />}
                className="dark:bg-ink dark:text-white"
              >
                Nous contacter
              </ButtonLink>
              <ButtonLink
                to="/catalogue"
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:border-white hover:text-white"
              >
                Explorer le catalogue
              </ButtonLink>
            </div>
          </div>
        </Reveal>
      </section>
    </MotionConfig>
  );
}
