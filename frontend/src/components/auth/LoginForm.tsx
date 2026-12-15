import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, MailWarning, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useAction } from '@/hooks/useAction';
import { authApi } from '@/services/api';
import { messageErreur, probleme } from '@/services/http';
import { useAuth } from '@/store/auth';
import type { AuthResponse } from '@/types/api';
import { GoogleButton } from './GoogleButton';
import { PasswordInput } from './PasswordInput';

const schema = z.object({
  email: z.string().trim().email('E-mail invalide.'),
  password: z.string().min(1, 'Mot de passe obligatoire.'),
});

/** Connexion unique pour tous les comptes (client, personnel, livreur) : redirection selon le rôle. */
export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuth((s) => s.setSession);
  const [alerte, setAlerte] = useState<string | null>(null);
  const [nonVerifie, setNonVerifie] = useState<string | null>(null);
  const renvoi = useAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const ouvrir = (r: AuthResponse) => {
    setSession(r);
    toast.success(`Bienvenue ${r.user.firstName} !`);
    const from = (location.state as { from?: string } | null)?.from;
    // Un client ne peut pas revenir vers l'administration ; le personnel arrive sur le tableau de bord.
    const permis = from && (r.user.staff || !from.startsWith('/admin')) ? from : null;
    navigate(permis ?? (r.user.staff ? '/admin' : '/compte'), { replace: true });
  };

  const envoyer = async (f: z.infer<typeof schema>) => {
    setAlerte(null);
    setNonVerifie(null);
    try {
      ouvrir(await authApi.login(f.email, f.password));
    } catch (e) {
      const p = probleme(e);
      if (p.code === 'EMAIL_NON_VERIFIE') setNonVerifie(f.email.trim());
      else if (p.code === 'TROP_DE_TENTATIVES' || p.code === 'COMPTE_DESACTIVE')
        setAlerte(p.detail ?? 'Connexion refusée.');
      else toast.error(messageErreur(e, 'Connexion impossible.'));
    }
  };

  return (
    <form onSubmit={handleSubmit(envoyer)} noValidate className="space-y-4">
      <GoogleButton onSession={ouvrir} onRefus={setAlerte} />
      {nonVerifie && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
        >
          <p className="flex gap-2">
            <MailWarning className="mt-0.5 size-4 shrink-0 text-amber-600" />
            Votre adresse e-mail n'est pas encore validée. Cliquez sur le lien reçu par e-mail.
          </p>
          <Button
            size="sm"
            variant="outline"
            loading={renvoi.pending}
            onClick={() =>
              renvoi.run(
                () => authApi.resendVerification(nonVerifie),
                'Un nouveau lien de validation vous a été envoyé.',
              )
            }
          >
            Renvoyer le lien
          </Button>
        </div>
      )}
      {alerte && (
        <p
          role="alert"
          className="flex gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300"
        >
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {alerte}
        </p>
      )}
      <Field label="E-mail" error={errors.email?.message}>
        {(a) => <Input {...a} type="email" autoComplete="email" autoFocus {...register('email')} />}
      </Field>
      <Field label="Mot de passe" error={errors.password?.message}>
        {(a) => <PasswordInput {...a} autoComplete="current-password" {...register('password')} />}
      </Field>
      <div className="flex justify-end">
        <Link to="/mot-de-passe-oublie" className="text-primary-ink text-sm hover:underline">
          Mot de passe oublié ?
        </Link>
      </div>
      <Button
        type="submit"
        className="w-full"
        size="lg"
        loading={isSubmitting}
        icon={<LogIn className="size-4" />}
      >
        Se connecter
      </Button>
    </form>
  );
}
