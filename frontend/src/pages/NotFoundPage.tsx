import { ButtonLink } from '@/components/ui/Button';
import { useTitle } from '@/hooks/useTitle';

export default function NotFoundPage() {
  useTitle('Page introuvable');
  return (
    <div className="container-nu flex min-h-[60vh] flex-col items-center justify-center gap-4 py-16 text-center">
      <p className="font-display text-gradient-clair text-8xl font-bold">404</p>
      <h1 className="text-2xl font-bold">Page introuvable</h1>
      <p className="text-muted max-w-md">Cette page n'existe pas ou a été déplacée.</p>
      <div className="flex gap-3">
        <ButtonLink to="/">Accueil</ButtonLink>
        <ButtonLink to="/catalogue" variant="outline">
          Catalogue
        </ButtonLink>
      </div>
    </div>
  );
}
