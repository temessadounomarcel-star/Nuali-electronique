import type { CategoryAdmin } from '@/types/api';

export interface CategorieAplatie {
  id: number;
  name: string;
  niveau: number;
  chemin: string;
  active: boolean;
}

/** Arbre → liste ordonnée avec niveau d'indentation (pour les listes déroulantes). */
export function aplatir(arbre: CategoryAdmin[], niveau = 0, parent = ''): CategorieAplatie[] {
  return arbre.flatMap((c) => {
    const chemin = parent ? `${parent} › ${c.name}` : c.name;
    return [
      { id: c.id, name: c.name, niveau, chemin, active: c.active },
      ...aplatir(c.children, niveau + 1, chemin),
    ];
  });
}
