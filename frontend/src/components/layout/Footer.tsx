import { Banknote, Clock, Headset, Mail, MapPin, Phone, ShieldCheck, Truck } from 'lucide-react';
import { Link } from 'react-router';
import { useCategories } from '@/store/categories';
import { useSettings } from '@/store/settings';
import { prix } from '@/utils/format';
import { PAGES_SITE } from '@/utils/sitePages';
import { Logo } from './Logo';

export function Footer() {
  const arbre = useCategories((s) => s.arbre);
  const s = useSettings((x) => x.settings);
  const atouts = [
    {
      icon: Truck,
      titre: 'Livraison rapide',
      texte: s?.freeShippingThreshold
        ? `Offerte dès ${prix(s.freeShippingThreshold)}`
        : 'En ville et hors ville',
    },
    { icon: Banknote, titre: 'Paiement à la livraison', texte: 'Vous payez à réception' },
    { icon: ShieldCheck, titre: 'Produits garantis', texte: 'Garantie indiquée sur chaque fiche' },
    { icon: Headset, titre: 'Conseil et SAV', texte: s?.contactPhone ?? 'Une équipe à votre écoute' },
  ];
  return (
    <footer className="bg-ink mt-20 text-white/80">
      <div className="bande-guinee h-1.5" aria-hidden />
      <div className="border-b border-white/10">
        <div className="container-nu grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {atouts.map(({ icon: Icon, titre, texte }) => (
            <div key={titre} className="flex items-center gap-3">
              <span className="bg-electric/15 text-cyan flex size-11 shrink-0 items-center justify-center rounded-xl">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">{titre}</span>
                <span className="text-xs text-white/60">{texte}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="container-nu grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo clair />
          <p className="text-sm leading-relaxed text-white/60">
            Ordinateurs, smartphones, audio, câbles et accessoires : la high-tech sélectionnée, au juste prix.
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold tracking-wider text-white uppercase">Catégories</h2>
          <ul className="space-y-2 text-sm">
            {arbre.map((c) => (
              <li key={c.id}>
                <Link to={`/categorie/${c.slug}`} className="hover:text-cyan">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold tracking-wider text-white uppercase">Service client</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/suivi" className="hover:text-cyan">
                Suivre ma commande
              </Link>
            </li>
            <li>
              <Link to="/compte" className="hover:text-cyan">
                Mon compte
              </Link>
            </li>
            <li>
              <Link to="/promotions" className="hover:text-cyan">
                Promotions
              </Link>
            </li>
            <li>
              <Link to="/marques" className="hover:text-cyan">
                Nos marques
              </Link>
            </li>
            {PAGES_SITE.map((p) => (
              <li key={p.slug}>
                <Link to={`/${p.slug}`} className="hover:text-cyan">
                  {p.lien}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-sm font-semibold tracking-wider text-white uppercase">Contact</h2>
          <ul className="space-y-3 text-sm">
            {s?.contactAddress && (
              <li className="flex gap-2">
                <MapPin className="text-cyan size-4 shrink-0 translate-y-0.5" aria-hidden />{' '}
                {s.contactAddress}
              </li>
            )}
            {s?.contactPhone && (
              <li className="flex gap-2">
                <Phone className="text-cyan size-4 shrink-0 translate-y-0.5" aria-hidden />
                <a href={`tel:${s.contactPhone.replace(/\s+/g, '')}`} className="hover:text-cyan">
                  {s.contactPhone}
                </a>
              </li>
            )}
            {s?.contactEmail && (
              <li className="flex gap-2">
                <Mail className="text-cyan size-4 shrink-0 translate-y-0.5" aria-hidden />
                <a href={`mailto:${s.contactEmail}`} className="hover:text-cyan break-all">
                  {s.contactEmail}
                </a>
              </li>
            )}
            {s?.openingHours && (
              <li className="flex gap-2">
                <Clock className="text-cyan size-4 shrink-0 translate-y-0.5" aria-hidden /> {s.openingHours}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-nu py-5 text-center text-xs text-white/50">
          © {new Date().getFullYear()} {s?.storeName ?? 'NUALI ELECTRONIQUE'}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}
