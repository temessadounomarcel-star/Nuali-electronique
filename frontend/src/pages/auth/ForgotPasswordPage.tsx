import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useAction } from '@/hooks/useAction';
import { useTitle } from '@/hooks/useTitle';
import { authApi } from '@/services/api';

/** Demande de réinitialisation (réponse identique que le compte existe ou non). */
export default function ForgotPasswordPage({ staff }: { staff?: boolean }) {
  useTitle('Mot de passe oublié');
  const [email, setEmail] = useState('');
  const [envoye, setEnvoye] = useState(false);
  const { pending, run } = useAction();

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const ok = await run(async () => {
      await authApi.forgotPassword(email.trim());
      return true;
    });
    if (ok) setEnvoye(true);
  };

  return (
    <AuthCard
      titre="Mot de passe oublié"
      sousTitre={envoye ? undefined : 'Recevez un lien pour choisir un nouveau mot de passe.'}
      pied={
        <Link to={staff ? '/connexion' : '/connexion'} className="text-primary-ink hover:underline">
          Retour à la connexion
        </Link>
      }
    >
      {envoye ? (
        <div className="space-y-3 text-center" role="status">
          <MailCheck className="text-primary mx-auto size-12" />
          <p>Si un compte correspond à {email}, un lien valable 30 minutes vient de lui être envoyé.</p>
        </div>
      ) : (
        <form onSubmit={envoyer} className="space-y-4">
          <Field label="E-mail" required>
            {(a) => (
              <Input
                {...a}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                required
              />
            )}
          </Field>
          <Button type="submit" className="w-full" size="lg" loading={pending}>
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
