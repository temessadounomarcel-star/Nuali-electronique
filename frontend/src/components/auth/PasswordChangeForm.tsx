import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { authApi } from '@/services/api';
import { messageErreur } from '@/services/http';
import { useAuth } from '@/store/auth';
import { schemaMotDePasse } from '@/utils/validation';
import { PasswordInput } from './PasswordInput';

const schema = z
  .object({
    current: z.string().min(1, 'Saisissez votre mot de passe actuel.'),
    password: schemaMotDePasse,
    confirmation: z.string(),
  })
  .refine((v) => v.password === v.confirmation, {
    path: ['confirmation'],
    message: 'Les mots de passe ne correspondent pas.',
  });

/** Changement de mot de passe : les autres sessions sont fermées, la session courante est renouvelée. */
export function PasswordChangeForm({
  onDone,
  onCancel,
}: { onDone?: () => void; onCancel?: () => void } = {}) {
  const setSession = useAuth((s) => s.setSession);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const envoyer = async (f: z.infer<typeof schema>) => {
    try {
      setSession(await authApi.changePassword(f.current, f.password));
      reset();
      toast.success('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
      onDone?.();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  return (
    <form onSubmit={handleSubmit(envoyer)} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Mot de passe actuel" required error={errors.current?.message} className="sm:col-span-2">
        {(a) => <PasswordInput {...a} autoComplete="current-password" {...register('current')} />}
      </Field>
      <Field label="Nouveau mot de passe" required error={errors.password?.message}>
        {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('password')} />}
      </Field>
      <Field label="Confirmation" required error={errors.confirmation?.message}>
        {(a) => <PasswordInput {...a} autoComplete="new-password" {...register('confirmation')} />}
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          Changer le mot de passe
        </Button>
      </div>
    </form>
  );
}
