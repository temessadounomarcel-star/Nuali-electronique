import { zodResolver } from '@hookform/resolvers/zod';
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  Clock,
  IdCard,
  KeyRound,
  Mail,
  Phone,
  Printer,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FORMATS_IMAGE } from '@/components/admin/ui';
import { Avatar } from '@/components/account/Avatar';
import { BadgeCarte, ImpressionBadge } from '@/components/account/Badge';
import { PasswordChangeForm } from '@/components/auth/PasswordChangeForm';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Field, Input } from '@/components/ui/Field';
import { Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useTitle } from '@/hooks/useTitle';
import { authApi } from '@/services/api';
import { messageErreur } from '@/services/http';
import { useAuth } from '@/store/auth';
import type { AuthUser } from '@/types/api';
import { date, dateHeure } from '@/utils/format';
import { numeroMembre } from '@/utils/membre';
import { schemaTelephoneFacultatif, vide } from '@/utils/validation';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est obligatoire.').max(80),
  lastName: z.string().trim().min(1, 'Le nom est obligatoire.').max(80),
  phone: schemaTelephoneFacultatif,
});
type Form = z.input<typeof schema>;

/** Photo de profil avec boutons de changement et de suppression. */
function PhotoProfil({ user }: { user: AuthUser }) {
  const setUser = useAuth((s) => s.setUser);
  const confirmer = useConfirm();
  const [envoi, setEnvoi] = useState(false);
  const agir = async (fn: () => Promise<AuthUser>, ok: string) => {
    setEnvoi(true);
    try {
      setUser(await fn());
      toast.success(ok);
    } catch (e) {
      toast.error(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <div className="relative w-fit shrink-0">
      <Avatar user={user} className="ring-card size-28 text-3xl ring-4 sm:size-32" />
      {envoi && (
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
          <Spinner />
        </span>
      )}
      <label
        className="bg-electric hover:bg-electric-dark ring-card absolute right-1 bottom-1 flex size-9 cursor-pointer items-center justify-center rounded-full text-white ring-4"
        title={user.avatar ? 'Changer la photo' : 'Ajouter une photo'}
      >
        <Camera className="size-4" />
        <input
          type="file"
          accept={FORMATS_IMAGE}
          className="sr-only"
          disabled={envoi}
          aria-label={user.avatar ? 'Changer la photo de profil' : 'Ajouter une photo de profil'}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void agir(() => authApi.uploadAvatar(f), 'Photo de profil mise à jour');
          }}
        />
      </label>
      {user.avatar && !envoi && (
        <button
          type="button"
          className="bg-card ring-card absolute top-1 right-1 flex size-8 items-center justify-center rounded-full text-red-600 shadow ring-2"
          aria-label="Retirer la photo de profil"
          title="Retirer la photo"
          onClick={async () => {
            if (
              await confirmer({
                titre: 'Retirer votre photo ?',
                message: 'Vos initiales seront affichées à la place.',
                danger: true,
                confirmer: 'Retirer',
              })
            )
              void agir(() => authApi.deleteAvatar(), 'Photo retirée');
          }}
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Explication du rôle d'un membre du personnel : description et droits, regroupés par domaine. */
function MonRole({ user }: { user: AuthUser }) {
  const groupes = new Map<string, string[]>();
  for (const p of user.permissionDetails ?? [])
    groupes.set(p.group, [...(groupes.get(p.group) ?? []), p.name]);
  return (
    <section className="card p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="bg-electric/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
          <ShieldCheck className="size-6" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">Mon rôle : {user.roleName}</h2>
          <p className="text-muted text-sm">
            {user.roleDescription ||
              "Votre rôle définit les sections de l'administration auxquelles vous avez accès."}
          </p>
        </div>
      </div>
      {groupes.size === 0 ? (
        <p className="text-muted text-sm">Aucun droit n'est attribué à ce rôle pour le moment.</p>
      ) : (
        <>
          <p className="mb-3 text-sm font-medium">Ce que vous pouvez faire :</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[...groupes].map(([groupe, droits]) => (
              <div key={groupe} className="bg-soft rounded-xl p-4">
                <p className="text-primary-ink mb-2 text-xs font-semibold tracking-wider uppercase">
                  {groupe}
                </p>
                <ul className="space-y-1.5 text-sm">
                  {droits.map((d) => (
                    <li key={d} className="flex gap-2">
                      <Check className="text-primary mt-0.5 size-4 shrink-0" /> {d}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
      <p className="text-muted mt-4 text-xs">
        Pour obtenir d'autres droits, adressez-vous à un super administrateur.
      </p>
    </section>
  );
}

/** Profil (client ou membre du personnel) : photo, identité, rôle, badge et mot de passe à la demande. */
export default function ProfilePage() {
  useTitle('Mon profil');
  const { user, setUser } = useAuth();
  const [motDePasse, setMotDePasse] = useState(false);
  const [badge, setBadge] = useState(false);
  const [impression, setImpression] = useState(false);
  const finImpression = useCallback(() => setImpression(false), []);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<Form>({
    resolver: zodResolver(schema),
    values: { firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', phone: user?.phone ?? '' },
  });

  if (!user) return null;

  const envoyer = async (f: Form) => {
    const v = schema.parse(f);
    try {
      const u = await authApi.updateProfile({
        firstName: v.firstName,
        lastName: v.lastName,
        phone: vide(v.phone),
      });
      setUser(u);
      reset({ firstName: u.firstName, lastName: u.lastName, phone: u.phone ?? '' });
      toast.success('Profil mis à jour');
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const infos = [
    { icon: Mail, l: 'E-mail', v: user.email },
    { icon: Phone, l: 'Téléphone', v: user.phone || 'Non renseigné' },
    { icon: IdCard, l: 'N° de membre', v: numeroMembre(user), mono: true },
    { icon: CalendarDays, l: 'Membre depuis', v: user.createdAt ? date(user.createdAt) : '—' },
    ...(user.staff ? [{ icon: Clock, l: 'Dernière connexion', v: dateHeure(user.lastLoginAt) }] : []),
  ];

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="bg-ink relative h-28 sm:h-32">
          <div
            className="from-rouge/60 via-jaune/30 to-vert/60 absolute inset-0 bg-gradient-to-r"
            aria-hidden
          />
          <div className="grid-tech absolute inset-0" aria-hidden />
        </div>
        <div className="px-6 pb-6">
          <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end">
            <PhotoProfil user={user} />
            <div className="min-w-0 flex-1 sm:pb-2">
              <h2 className="truncate text-2xl font-bold">
                {user.firstName} {user.lastName}
              </h2>
              <p className="text-primary-ink mt-1 flex items-center gap-1.5 text-sm font-semibold">
                <BadgeCheck className="size-4" /> {user.staff ? user.roleName : 'Client'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:pb-2">
              <Button variant="outline" icon={<IdCard className="size-4" />} onClick={() => setBadge(true)}>
                Mon badge
              </Button>
              <Button
                variant="soft"
                icon={<KeyRound className="size-4" />}
                onClick={() => setMotDePasse(true)}
              >
                Changer le mot de passe
              </Button>
            </div>
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {infos.map(({ icon: Icon, l, v, mono }) => (
              <div key={l} className="flex min-w-0 items-center gap-3">
                <span className="bg-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <dt className="text-muted text-xs">{l}</dt>
                  <dd
                    className={
                      mono ? 'truncate font-mono text-sm font-medium' : 'truncate text-sm font-medium'
                    }
                  >
                    {v}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {user.staff && <MonRole user={user} />}

      <section className="card p-6">
        <h2 className="mb-5 text-lg font-semibold">Informations personnelles</h2>
        <form onSubmit={handleSubmit(envoyer)} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="Prénom" required error={errors.firstName?.message}>
            {(a) => <Input {...a} autoComplete="given-name" {...register('firstName')} />}
          </Field>
          <Field label="Nom" required error={errors.lastName?.message}>
            {(a) => <Input {...a} autoComplete="family-name" {...register('lastName')} />}
          </Field>
          <Field label="E-mail" hint="L'adresse e-mail sert d'identifiant et ne peut pas être modifiée.">
            {(a) => <Input {...a} value={user.email} disabled readOnly />}
          </Field>
          <Field label="Téléphone" error={errors.phone?.message}>
            {(a) => <Input {...a} type="tel" autoComplete="tel" {...register('phone')} />}
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              Enregistrer
            </Button>
          </div>
        </form>
      </section>

      <Modal open={motDePasse} onClose={() => setMotDePasse(false)} title="Changer le mot de passe">
        <p className="text-muted mb-4 text-sm">
          Après le changement, vos autres appareils seront déconnectés.
        </p>
        <PasswordChangeForm onDone={() => setMotDePasse(false)} onCancel={() => setMotDePasse(false)} />
      </Modal>

      <Modal
        open={badge}
        onClose={() => setBadge(false)}
        title="Mon badge"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBadge(false)}>
              Fermer
            </Button>
            <Button icon={<Printer className="size-4" />} onClick={() => setImpression(true)}>
              Imprimer
            </Button>
          </>
        }
      >
        <div className="flex justify-center overflow-x-auto py-2">
          <div className="origin-top scale-[0.85] sm:scale-100">
            <BadgeCarte user={user} />
          </div>
        </div>
        <p className="text-muted mt-3 text-center text-xs">
          Format carte (85,6 × 54 mm). Ajoutez une photo de profil pour qu'elle figure sur le badge.
        </p>
      </Modal>
      {impression && <ImpressionBadge user={user} onDone={finImpression} />}
    </div>
  );
}
