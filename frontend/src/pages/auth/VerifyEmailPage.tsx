import { CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { AuthCard } from '@/components/auth/AuthCard';
import { Spinner } from '@/components/ui/feedback';
import { useTitle } from '@/hooks/useTitle';
import { authApi } from '@/services/api';
import { messageErreur } from '@/services/http';
import { useAuth } from '@/store/auth';

/** Lien reçu par e-mail après l'inscription : valide l'adresse puis ouvre la session du client. */
export default function VerifyEmailPage() {
  useTitle("Validation de l'e-mail");
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const token = useSearchParams()[0].get('token');
  const [resultat, setResultat] = useState<{ ok?: boolean; message?: string }>({});
  const etat = token ? resultat : { ok: false, message: 'Lien incomplet.' };
  const fait = useRef(false);

  useEffect(() => {
    if (fait.current || !token) return;
    fait.current = true;
    authApi
      .verifyEmail(token)
      .then((r) => {
        setSession(r);
        setResultat({ ok: true });
        toast.success(`Adresse validée. Bienvenue ${r.user.firstName} !`);
        setTimeout(() => navigate('/compte', { replace: true }), 1500);
      })
      .catch((e) => setResultat({ ok: false, message: messageErreur(e, 'Lien invalide ou expiré.') }));
  }, [token, navigate, setSession]);

  return (
    <AuthCard titre="Validation de l'e-mail">
      {etat.ok === undefined ? (
        <Spinner label="Validation en cours…" />
      ) : etat.ok ? (
        <div className="space-y-4 text-center" role="status">
          <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
          <p>Votre adresse est validée, votre compte est actif. Redirection vers votre espace…</p>
        </div>
      ) : (
        <div className="space-y-4 text-center" role="alert">
          <XCircle className="mx-auto size-12 text-red-500" />
          <p>{etat.message}</p>
          <p className="text-muted text-sm">Connectez-vous : vous pourrez demander un nouveau lien.</p>
          <Link to="/connexion" className="text-primary-ink font-medium underline">
            Se connecter
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
