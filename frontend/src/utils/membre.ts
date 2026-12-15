import type { AuthUser } from '@/types/api';

/** Numéro affiché sur le profil et le badge (identifiant du compte, sur 6 chiffres). */
export const numeroMembre = (u: Pick<AuthUser, 'id' | 'staff'>) =>
  `${u.staff ? 'STAFF' : 'CLIENT'}-${String(u.id).padStart(6, '0')}`;
