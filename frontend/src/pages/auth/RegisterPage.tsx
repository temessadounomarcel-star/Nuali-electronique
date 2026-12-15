import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { AuthCard } from '@/components/auth/AuthCard';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { useAuth } from '@/store/auth';
import type { AuthResponse } from '@/types/api';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Field';
import { useAction } from '@/hooks/useAction';
import { useTitle } from '@/hooks/useTitle';
import { authApi } from '@/services/api';
import { messageErreur } from '@/services/http';
import { schemaEmail, schemaMotDePasse, schemaTelephoneFacultatif, vide } from '@/utils/validation';

const schema = z
  .object({
    firstName: z.string().trim().min(1, 'Le prénom est obligatoire.').max(80),
    lastName: z.string().trim().min(1, 'Le nom est obligatoire.').max(80),
    email: schemaEmail,
    phone: schemaTelephoneFacultatif,
    password: schemaMotDePasse,
    confirmation: z.string(),
  })
  .refine((v) => v.password === v.confirmation, {
    path: ['confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });
type Form = z.input<typeof schema>;

export default function RegisterPage() {
  useTitle('Créer un compte');
  const [envoye, setEnvoye] = useState<string | null>(null);
  const navigate = useNavigate();
  const setSession = useAuth((s) => s.setSession);
  const viaGoogle = (r: AuthResponse) => {
    setSession(r);
    toast.success(`Bienvenue ${r.user.firstName} !`);
    navigate(r.user.staff ? '/admin' : '/compte', { replace: true });
  };
  const renvoi = useAction();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const envoyer = async (f: Form) => {
    const v = schema.parse(f);
    try {
      const r = await authApi.register({
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone: vide(v.phone),
        password: v.password,
      });
      setEnvoye(r.email);
    } catch (e) {
      toast.error(messageErreur(e, 'Inscription impossible.'));
    }
  };

  if (envoye) {
    return (
      <AuthCard titre="Vérifiez votre boîte mail">
        <div className="space-y-4 text-center">
          <MailCheck className="text-primary mx-auto size-14" />
          <p>
            Un lien de validation a été envoyé à <strong>{envoye}</strong>. Cliquez dessus pour activer votre
            compte (valable 48 heures).
          </p>
          <Button
            variant="outline"
            loading={renvoi.pending}
            onClick={() => renvoi.run(() => authApi.resendVerification(envoye), 'Nouveau lien envoyé.')}
          >
            Renvoyer le lien
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      titre="Créer un compte"
      sousTitre="Suivez vos commandes, enregistrez vos adresses et vos favoris."
      pied={
        <>
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="text-primary-ink font-medium hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(envoyer)} noValidate className="space-y-4">
        <GoogleButton onSession={viaGoogle} onRefus={(m) => toast.error(m)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom" required error={errors.firstName?.message}>
            {(a) => <Input {...a} autoComplete="given-name" {...register('firstName')} />}
          </Field>
          <Field label="Nom" required error={errors.lastName?.message}>
            {(a) => <Input {...a} autoComplete="family-name" {...register('lastName')} />}
          </Field>
        </div>
        <Field label="E-mail" required error={errors.email?.message}>
          {(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}
        </Field>
        <Field label="Téléphone" error={errors.phone?.message}>
          {(a) => <Input {...a} type="tel" autoComplete="tel" {...register('phone')} />}
        </Field>
        <Field
          label="Mot de passe"
          required
          error={errors.password?.message}
          hint="8 caractères minimum, avec au moins une lettre et un chiffre."
        >
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('password')} />}
        </Field>
        <Field label="Confirmer le mot de passe" required error={errors.confirmation?.message}>
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('confirmation')} />}
        </Field>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          loading={isSubmitting}
          icon={<UserPlus className="size-4" />}
        >
          Créer mon compte
        </Button>
      </form>
    </AuthCard>
  );
}
