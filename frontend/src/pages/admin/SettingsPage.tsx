import { useState } from 'react';
import { AdminHeader, Card } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { useSettings } from '@/store/settings';

const GROUPES: {
  titre: string;
  champs: { k: string; l: string; hint?: string; type?: string; long?: boolean }[];
}[] = [
  {
    titre: 'Boutique',
    champs: [
      { k: 'store_name', l: 'Nom de la boutique' },
      { k: 'currency', l: 'Devise affichée', hint: 'Ex. DH, MAD, €, FCFA.' },
      {
        k: 'announcement',
        l: "Bandeau d'annonce",
        hint: 'Affiché en haut de toutes les pages. Vide pour le masquer.',
        long: true,
      },
    ],
  },
  {
    titre: 'Commande et livraison',
    champs: [
      {
        k: 'free_shipping_threshold',
        l: 'Livraison offerte à partir de',
        type: 'number',
        hint: '0 ou vide : jamais offerte.',
      },
      { k: 'max_quantity_per_item', l: 'Quantité maximale par article', type: 'number' },
    ],
  },
  {
    titre: 'Contact',
    champs: [
      { k: 'contact_email', l: 'E-mail', type: 'email' },
      { k: 'contact_phone', l: 'Téléphone', type: 'tel' },
      { k: 'contact_address', l: 'Adresse', long: true },
      { k: 'opening_hours', l: 'Horaires' },
    ],
  },
];

function Formulaire({
  initial,
  onSaved,
}: {
  initial: Record<string, string>;
  onSaved: (v: Record<string, string>) => void;
}) {
  const [v, setV] = useState(initial);
  const { pending, run } = useAction();
  const modifies = Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== initial[k]));
  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run(() => adminApi.saveSettings(modifies), 'Paramètres enregistrés');
    if (r) {
      void useSettings.getState().charger();
      onSaved(r);
    }
  };
  return (
    <form onSubmit={enregistrer} className="space-y-6">
      {GROUPES.map((g) => (
        <Card key={g.titre} titre={g.titre}>
          <div className="grid gap-4 sm:grid-cols-2">
            {g.champs.map((c) => (
              <Field key={c.k} label={c.l} hint={c.hint} className={c.long ? 'sm:col-span-2' : ''}>
                {(p) =>
                  c.long ? (
                    <Textarea
                      {...p}
                      rows={2}
                      className="min-h-16"
                      value={v[c.k] ?? ''}
                      onChange={(e) => setV({ ...v, [c.k]: e.target.value })}
                      maxLength={1000}
                    />
                  ) : (
                    <Input
                      {...p}
                      type={c.type ?? 'text'}
                      min={c.type === 'number' ? 0 : undefined}
                      step={c.type === 'number' ? 'any' : undefined}
                      value={v[c.k] ?? ''}
                      onChange={(e) => setV({ ...v, [c.k]: e.target.value })}
                      maxLength={1000}
                    />
                  )
                }
              </Field>
            ))}
          </div>
        </Card>
      ))}
      <div className="flex justify-end">
        <Button type="submit" loading={pending} disabled={Object.keys(modifies).length === 0}>
          Enregistrer les modifications
        </Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  useTitle('Paramètres');
  const { data, error, loading, reload, setData } = useApi(() => adminApi.settings(), []);
  return (
    <div>
      <AdminHeader
        titre="Paramètres"
        description="Informations de la boutique, règles de commande et coordonnées."
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading || !data ? (
        <Spinner />
      ) : (
        <Formulaire key={JSON.stringify(data)} initial={data} onSaved={setData} />
      )}
    </div>
  );
}
