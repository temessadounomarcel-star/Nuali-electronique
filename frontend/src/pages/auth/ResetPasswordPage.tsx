import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { AuthCard } from '@/components/auth/AuthCard';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useTitle } from '@/hooks/useTitle';
import { authApi } from '@/services/api';
import { messageErreur } from '@/services/http';
import { schemaMotDePasse } from '@/utils/validation';

const schema = z
  .object({ password: schemaMotDePasse, confirmation: z.string() })
  .refine((v) => v.password === v.confirmation, {
    path: ['confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });

export default function ResetPasswordPage({ staff }: { staff?: boolean }) {
  useTitle('Nouveau mot de passe');
  const token = useSearchParams()[0].get('token');
  const [fait, setFait] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const connexion = staff ? '/connexion' : '/connexion';

  const envoyer = async (f: z.infer<typeof schema>) => {
    try {
      await authApi.resetPassword(token ?? '', f.password);
      setFait(true);
    } catch (e) {
      toast.error(messageErreur(e, 'Lien invalide ou expiré.'));
    }
  };

  return (
    <AuthCard titre="Nouveau mot de passe">
      {!token ? (
        <p className="text-center" role="alert">
          Lien incomplet.{' '}
          <Link
            to={staff ? '/admin/mot-de-passe-oublie' : '/mot-de-passe-oublie'}
            className="text-primary-ink underline"
          >
            Refaire une demande
          </Link>
        </p>
      ) : fait ? (
        <div className="space-y-4 text-center" role="status">
          <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
          <p>Votre mot de passe a été modifié. Toutes vos sessions ont été fermées par sécurité.</p>
          <Link to={connexion} className="text-primary-ink font-medium underline">
            Se connecter
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(envoyer)} noValidate className="space-y-4">
          <Field
            label="Nouveau mot de passe"
            required
            error={errors.password?.message}
            hint="8 caractères minimum, avec une lettre et un chiffre."
          >
            {(a) => <PasswordInput {...a} autoComplete="new-password" autoFocus {...register('password')} />}
          </Field>
          <Field label="Confirmation" required error={errors.confirmation?.message}>
            {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('confirmation')} />}
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Enregistrer
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
