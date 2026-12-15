import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/account/Avatar';
import { toast } from 'sonner';
import { AdminHeader, IconAction, Table } from '@/components/admin/ui';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Badge, ErrorState, Spinner } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import { useAuth } from '@/store/auth';
import type { PermissionDto, RoleDto, StaffDto } from '@/types/api';
import { cn } from '@/utils/cn';
import { dateHeure } from '@/utils/format';
import { vide } from '@/utils/validation';

function FormStaff({ s, roles, onDone }: { s: StaffDto | null; roles: RoleDto[]; onDone: () => void }) {
  const moi = useAuth((x) => x.user?.id) === s?.id;
  const [f, setF] = useState({
    firstName: s?.firstName ?? '',
    lastName: s?.lastName ?? '',
    email: s?.email ?? '',
    phone: s?.phone ?? '',
    roleId: s?.roleId ?? roles.find((r) => r.code === 'ORDER_MANAGER')?.id ?? roles[0]?.id,
    active: s?.active ?? true,
    password: '',
  });
  const { pending, run } = useAction();
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const commun = {
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      phone: vide(f.phone),
      roleId: f.roleId,
    };
    const r = await run(
      () =>
        s
          ? adminApi.updateStaff(s.id, { ...commun, active: f.active, newPassword: vide(f.password) })
          : adminApi.createStaff({ ...commun, email: f.email.trim(), password: f.password }),
      s ? 'Compte mis à jour' : 'Compte créé',
    );
    if (r) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Prénom" required>
        {(p) => (
          <Input
            {...p}
            value={f.firstName}
            onChange={(e) => setF({ ...f, firstName: e.target.value })}
            maxLength={80}
            required
            autoFocus
          />
        )}
      </Field>
      <Field label="Nom" required>
        {(p) => (
          <Input
            {...p}
            value={f.lastName}
            onChange={(e) => setF({ ...f, lastName: e.target.value })}
            maxLength={80}
            required
          />
        )}
      </Field>
      <Field label="E-mail" required>
        {(p) => (
          <Input
            {...p}
            type="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            disabled={Boolean(s)}
            required
          />
        )}
      </Field>
      <Field label="Téléphone">
        {(p) => (
          <Input {...p} type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        )}
      </Field>
      <Field label="Rôle" required hint={moi ? 'Vous ne pouvez pas changer votre propre rôle.' : undefined}>
        {(p) => (
          <Select
            {...p}
            value={f.roleId}
            onChange={(e) => setF({ ...f, roleId: Number(e.target.value) })}
            disabled={moi}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label={s ? 'Nouveau mot de passe' : 'Mot de passe'}
        required={!s}
        hint={
          s
            ? 'Vide : inchangé. Les sessions de ce compte seront fermées.'
            : '8 caractères minimum, une lettre et un chiffre.'
        }
      >
        {(p) => (
          <PasswordInput
            {...p}
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            required={!s}
          />
        )}
      </Field>
      {s && (
        <Checkbox
          label="Compte actif"
          checked={f.active}
          onChange={(e) => setF({ ...f, active: e.target.checked })}
          disabled={moi}
        />
      )}
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

function FormRole({
  r,
  permissions,
  onDone,
}: {
  r: RoleDto | null;
  permissions: PermissionDto[];
  onDone: () => void;
}) {
  const [f, setF] = useState({
    code: r?.code ?? '',
    name: r?.name ?? '',
    description: r?.description ?? '',
    permissions: r?.permissions ?? [],
  });
  const { pending, run } = useAction();
  const groupes = [...new Set(permissions.map((p) => p.group))];
  const protege = r?.code === 'SUPER_ADMIN';
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await run(
      () => (r ? adminApi.updateRole(r.id, f) : adminApi.createRole(f)),
      'Rôle enregistré',
    );
    if (res) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom" required>
        {(p) => (
          <Input
            {...p}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            maxLength={80}
            required
            autoFocus
          />
        )}
      </Field>
      <Field
        label="Code"
        hint={r ? 'Non modifiable.' : 'Généré depuis le nom si vide (MAJUSCULES, chiffres, _).'}
      >
        {(p) => (
          <Input
            {...p}
            value={f.code}
            onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })}
            maxLength={40}
            className="font-mono"
            disabled={Boolean(r)}
          />
        )}
      </Field>
      <Field label="Description" className="sm:col-span-2">
        {(p) => (
          <Textarea
            {...p}
            rows={2}
            className="min-h-16"
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            maxLength={255}
          />
        )}
      </Field>
      <div className="space-y-4 sm:col-span-2">
        {protege && (
          <p className="text-muted flex items-center gap-2 text-sm">
            <Lock className="size-4" /> Le super administrateur dispose toujours de tous les droits.
          </p>
        )}
        {groupes.map((g) => (
          <fieldset key={g}>
            <legend className="mb-2 text-sm font-semibold">{g}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {permissions
                .filter((p) => p.group === g)
                .map((p) => (
                  <Checkbox
                    key={p.code}
                    label={p.name}
                    disabled={protege}
                    checked={protege || f.permissions.includes(p.code)}
                    onChange={(e) =>
                      setF({
                        ...f,
                        permissions: e.target.checked
                          ? [...f.permissions, p.code]
                          : f.permissions.filter((x) => x !== p.code),
                      })
                    }
                  />
                ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending} disabled={protege}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function StaffPage() {
  useTitle('Personnel');
  const [onglet, setOnglet] = useState<'personnel' | 'roles'>('personnel');
  const staff = useApi(() => adminApi.staff(), []);
  const roles = useApi(() => adminApi.roles(), []);
  const permissions = useApi(() => adminApi.permissions(), []);
  const [editS, setEditS] = useState<StaffDto | null | undefined>(undefined);
  const [editR, setEditR] = useState<RoleDto | null | undefined>(undefined);
  const moi = useAuth((x) => x.user?.id);
  const confirmer = useConfirm();

  const supprimer = async (titre: string, fn: () => Promise<void>, apres: () => void) => {
    if (
      !(await confirmer({
        titre,
        message: 'Cette action est définitive.',
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await fn();
      toast.success('Supprimé');
      apres();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const erreur = staff.error ?? roles.error ?? permissions.error;
  return (
    <div>
      <AdminHeader
        titre="Personnel et rôles"
        description="Comptes de l'équipe et droits d'accès de chaque rôle."
        actions={
          <Button
            icon={<Plus className="size-4" />}
            onClick={() => (onglet === 'personnel' ? setEditS(null) : setEditR(null))}
            disabled={!roles.data}
          >
            {onglet === 'personnel' ? 'Nouveau membre' : 'Nouveau rôle'}
          </Button>
        }
      />
      <div className="border-line mb-5 flex gap-1 border-b" role="tablist">
        {(
          [
            ['personnel', 'Personnel'],
            ['roles', 'Rôles et permissions'],
          ] as const
        ).map(([id, l]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={onglet === id}
            onClick={() => setOnglet(id)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold',
              onglet === id ? 'border-electric text-primary-ink' : 'text-muted border-transparent',
            )}
          >
            {l}
          </button>
        ))}
      </div>
      {erreur ? (
        <ErrorState
          error={erreur}
          onRetry={() => {
            staff.reload();
            roles.reload();
            permissions.reload();
          }}
        />
      ) : !staff.data || !roles.data || !permissions.data ? (
        <Spinner />
      ) : onglet === 'personnel' ? (
        <Table>
          <thead>
            <tr>
              <th>Membre</th>
              <th>Rôle</th>
              <th>Dernière connexion</th>
              <th>Statut</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.data.map((s) => (
              <tr key={s.id}>
                <td>
                  <Avatar user={s} className="mr-2 size-8 align-middle text-xs" />
                  <span className="font-medium">
                    {s.firstName} {s.lastName}
                  </span>
                  {s.id === moi && (
                    <Badge ton="info" className="ml-2">
                      Vous
                    </Badge>
                  )}
                  <span className="text-muted block text-xs">{s.email}</span>
                </td>
                <td>{s.roleName}</td>
                <td className="text-muted">{dateHeure(s.lastLoginAt)}</td>
                <td>
                  <Badge ton={s.active ? 'success' : 'neutral'}>{s.active ? 'Actif' : 'Désactivé'}</Badge>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <IconAction label="Modifier" onClick={() => setEditS(s)}>
                      <Pencil className="size-4" />
                    </IconAction>
                    <IconAction
                      label="Supprimer"
                      danger
                      disabled={s.id === moi}
                      onClick={() =>
                        supprimer(
                          `Supprimer le compte de ${s.firstName} ?`,
                          () => adminApi.deleteStaff(s.id),
                          staff.reload,
                        )
                      }
                    >
                      <Trash2 className="size-4" />
                    </IconAction>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {roles.data.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {r.name} {r.systemRole && <Badge className="ml-1">Système</Badge>}
                  </p>
                  <p className="text-muted text-xs">
                    {r.code} · {r.userCount} membre(s)
                  </p>
                  {r.description && <p className="text-muted mt-1 text-sm">{r.description}</p>}
                </div>
                <IconAction label="Modifier" onClick={() => setEditR(r)}>
                  <Pencil className="size-4" />
                </IconAction>
                {!r.systemRole && (
                  <IconAction
                    label="Supprimer"
                    danger
                    onClick={() =>
                      supprimer(
                        `Supprimer le rôle ${r.name} ?`,
                        () => adminApi.deleteRole(r.id),
                        roles.reload,
                      )
                    }
                  >
                    <Trash2 className="size-4" />
                  </IconAction>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(r.code === 'SUPER_ADMIN'
                  ? (permissions.data?.map((p) => p.code) ?? [])
                  : r.permissions
                ).map((code) => (
                  <Badge key={code} ton="info">
                    {permissions.data?.find((p) => p.code === code)?.name ?? code}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={editS !== undefined}
        onClose={() => setEditS(undefined)}
        title={editS ? 'Modifier le membre' : 'Nouveau membre du personnel'}
        size="lg"
      >
        {editS !== undefined && roles.data && (
          <FormStaff
            key={editS?.id ?? 'n'}
            s={editS}
            roles={roles.data}
            onDone={() => {
              setEditS(undefined);
              staff.reload();
              roles.reload();
            }}
          />
        )}
      </Modal>
      <Modal
        open={editR !== undefined}
        onClose={() => setEditR(undefined)}
        title={editR ? `Rôle : ${editR.name}` : 'Nouveau rôle'}
        size="lg"
      >
        {editR !== undefined && permissions.data && (
          <FormRole
            key={editR?.id ?? 'n'}
            r={editR}
            permissions={permissions.data}
            onDone={() => {
              setEditR(undefined);
              roles.reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
