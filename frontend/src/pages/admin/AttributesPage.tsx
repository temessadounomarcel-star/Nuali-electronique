import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, Table } from '@/components/admin/ui';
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
import type { AttributeDto, AttributeType } from '@/types/api';

const TYPES: Record<AttributeType, string> = {
  TEXT: 'Texte',
  NUMBER: 'Nombre',
  BOOLEAN: 'Oui / Non',
  SELECT: 'Liste de choix',
};

function Formulaire({ a, onDone }: { a: AttributeDto | null; onDone: () => void }) {
  const [code, setCode] = useState(a?.code ?? '');
  const [name, setName] = useState(a?.name ?? '');
  const [type, setType] = useState<AttributeType>(a?.type ?? 'TEXT');
  const [unit, setUnit] = useState(a?.unit ?? '');
  const [options, setOptions] = useState((a?.options ?? []).join('\n'));
  const [filterable, setFilterable] = useState(a?.filterable ?? false);
  const { pending, run } = useAction();

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const corps = {
      code: code.trim(),
      name: name.trim(),
      type,
      unit: unit.trim() || null,
      options:
        type === 'SELECT'
          ? options
              .split('\n')
              .map((o) => o.trim())
              .filter(Boolean)
          : [],
      filterable,
    };
    const r = await run(
      () => (a ? adminApi.updateAttribute(a.id, corps) : adminApi.createAttribute(corps)),
      'Caractéristique enregistrée',
    );
    if (r) onDone();
  };

  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom" required>
        {(p) => (
          <Input {...p} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus />
        )}
      </Field>
      <Field
        label="Code"
        hint={
          a
            ? 'Le code ne change pas après création.'
            : 'Généré depuis le nom si vide (minuscules, chiffres, _).'
        }
      >
        {(p) => (
          <Input
            {...p}
            value={code}
            onChange={(e) => setCode(e.target.value.toLowerCase())}
            maxLength={60}
            className="font-mono"
            disabled={Boolean(a)}
          />
        )}
      </Field>
      <Field label="Type">
        {(p) => (
          <Select {...p} value={type} onChange={(e) => setType(e.target.value as AttributeType)}>
            {Object.entries(TYPES).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Unité">
        {(p) => (
          <Input
            {...p}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            maxLength={20}
            placeholder="Go, pouces, mAh…"
          />
        )}
      </Field>
      {type === 'SELECT' && (
        <Field label="Choix possibles" hint="Un choix par ligne." className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={6} value={options} onChange={(e) => setOptions(e.target.value)} />}
        </Field>
      )}
      <Checkbox
        label="Filtrable dans le catalogue"
        checked={filterable}
        onChange={(e) => setFilterable(e.target.checked)}
        className="sm:col-span-2"
      />
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function AttributesPage() {
  useTitle('Caractéristiques');
  const { data, error, loading, reload } = useApi(() => adminApi.attributes(), []);
  const [edition, setEdition] = useState<AttributeDto | null | undefined>(undefined);
  const [q, setQ] = useState('');
  const confirmer = useConfirm();

  const supprimer = async (a: AttributeDto) => {
    if (
      !(await confirmer({
        titre: 'Supprimer la caractéristique ?',
        message: `« ${a.name} » et ses valeurs sur tous les produits seront supprimées.`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      await adminApi.deleteAttribute(a.id);
      toast.success('Caractéristique supprimée');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };
  const liste = data?.filter((a) => `${a.name} ${a.code}`.toLowerCase().includes(q.toLowerCase())) ?? [];

  return (
    <div>
      <AdminHeader
        titre="Caractéristiques techniques"
        description="Bibliothèque des spécifications, associées ensuite aux catégories."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEdition(null)}>
            Nouvelle caractéristique
          </Button>
        }
      />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Rechercher…"
        className="mb-4 max-w-xs"
        aria-label="Rechercher"
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Code</th>
              <th>Type</th>
              <th>Choix</th>
              <th>Filtre</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((a) => (
              <tr key={a.id}>
                <td className="font-medium">
                  {a.name}
                  {a.unit && <span className="text-muted"> ({a.unit})</span>}
                </td>
                <td className="text-muted font-mono text-xs">{a.code}</td>
                <td>
                  <Badge>{TYPES[a.type]}</Badge>
                </td>
                <td className="text-muted max-w-xs truncate text-xs">{a.options.join(', ')}</td>
                <td>
                  {a.filterable ? <Badge ton="info">Oui</Badge> : <span className="text-muted">—</span>}
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <IconAction label="Modifier" onClick={() => setEdition(a)}>
                      <Pencil className="size-4" />
                    </IconAction>
                    <IconAction label="Supprimer" danger onClick={() => supprimer(a)}>
                      <Trash2 className="size-4" />
                    </IconAction>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Modal
        open={edition !== undefined}
        onClose={() => setEdition(undefined)}
        title={edition ? 'Modifier la caractéristique' : 'Nouvelle caractéristique'}
        size="lg"
      >
        {edition !== undefined && (
          <Formulaire
            key={edition?.id ?? 'n'}
            a={edition}
            onDone={() => {
              setEdition(undefined);
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
