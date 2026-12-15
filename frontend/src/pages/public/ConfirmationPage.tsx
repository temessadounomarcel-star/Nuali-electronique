import { CheckCircle2, Copy } from 'lucide-react';
import { Navigate, useLocation } from 'react-router';
import { toast } from 'sonner';
import { ButtonLink } from '@/components/ui/Button';
import { useTitle } from '@/hooks/useTitle';
import { useAuth } from '@/store/auth';
import type { OrderDetail } from '@/types/api';
import { prix } from '@/utils/format';

export default function ConfirmationPage() {
  useTitle('Commande confirmée');
  const commande = (useLocation().state as { commande?: OrderDetail } | null)?.commande;
  const user = useAuth((s) => s.user);
  if (!commande) return <Navigate to="/" replace />;

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(commande.trackingCode);
      toast.success('Code de suivi copié');
    } catch {
      toast.error('Copie impossible : notez le code affiché.');
    }
  };

  return (
    <div className="container-nu max-w-2xl py-16 text-center">
      <CheckCircle2 className="mx-auto size-16 text-emerald-500" />
      <h1 className="mt-4 text-3xl font-bold">Merci pour votre commande !</h1>
      <p className="text-muted mt-2">
        Commande <strong className="text-fg">{commande.orderNumber}</strong> enregistrée pour un total de{' '}
        <strong className="text-fg">{prix(commande.total)}</strong>, à régler à la livraison.
      </p>
      <p className="text-muted mt-1 text-sm">Un e-mail de confirmation a été envoyé à {commande.email}.</p>
      <div className="card mx-auto mt-8 max-w-md p-5">
        <p className="text-muted text-sm">Votre code de suivi</p>
        <div className="mt-1 flex items-center justify-center gap-2">
          <code className="font-display text-xl font-bold tracking-wider">{commande.trackingCode}</code>
          <button type="button" onClick={copier} className="hover:bg-soft rounded-lg p-2" aria-label="Copier le code de suivi">
            <Copy className="size-4" />
          </button>
        </div>
        <p className="text-muted mt-2 text-xs">Conservez-le pour suivre votre livraison, même sans compte.</p>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to={`/suivi/${commande.trackingCode}`}>Suivre ma commande</ButtonLink>
        {user && !user.staff && (
          <ButtonLink to={`/compte/commandes/${commande.id}`} variant="outline">
            Voir dans mon compte
          </ButtonLink>
        )}
        <ButtonLink to="/catalogue" variant="ghost">
          Continuer mes achats
        </ButtonLink>
      </div>
    </div>
  );
}
