import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader, IconAction, Table } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner, type Ton } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { Modal } from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import type { CouponDto, DiscountType, ProductMini, PromotionDto } from '@/types/api';
import { cn } from '@/utils/cn';
import { date, depuisSaisie, prix, versSaisie } from '@/utils/format';

const STATUTS: Record<string, { l: string; ton: Ton }> = {
  ACTIVE: { l: 'En cours', ton: 'success' },
  UPCOMING: { l: 'À venir', ton: 'info' },
  EXPIRED: { l: 'Terminée', ton: 'neutral' },
  DISABLED: { l: 'Désactivée', ton: 'neutral' },
  EXHAUSTED: { l: 'Épuisé', ton: 'warning' },
};
const remise = (type: DiscountType, v: number) => (type === 'PERCENT' ? `-${Number(v)} %` : `-${prix(v)}`);
const dans = (jours: number) => new Date(Date.now() + jours * 86400000).toISOString();

/** Sélection des produits concernés par une promotion (recherche serveur). */
function ChoixProduits({
  valeur,
  onChange,
}: {
  valeur: ProductMini[];
  onChange: (p: ProductMini[]) => void;
}) {
  const [q, setQ] = useState('');
  const terme = useDebounce(q, 250);
  const res = useApi(
    () => (terme.length >= 2 ? adminApi.products({ q: terme, size: 8 }) : Promise.resolve(null)),
    [terme],
  );
  const ids = new Set(valeur.map((p) => p.id));
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher un produit à ajouter…"
          className="pl-9"
          aria-label="Rechercher un produit"
        />
        {res.data && res.data.content.length > 0 && (
          <ul className="card shadow-card absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-y-auto p-1">
            {res.data.content.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={ids.has(p.id)}
                  onClick={() => {
                    onChange([
                      ...valeur,
                      { id: p.id, name: p.name, reference: p.reference, image: p.image, price: p.price },
                    ]);
                    setQ('');
                  }}
                  className="hover:bg-soft flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm disabled:opacity-40"
                >
                  <ProductImage
                    src={p.image}
                    alt=""
                    icon={null}
                    className="size-8 rounded"
                    imgClassName="p-0.5"
                  />
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="text-muted text-xs">{prix(p.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ul className="border-line max-h-56 divide-y divide-[var(--nu-line)] overflow-y-auto rounded-xl border">
        {valeur.length === 0 && <li className="text-muted p-3 text-sm">Aucun produit sélectionné.</li>}
        {valeur.map((p) => (
          <li key={p.id} className="flex items-center gap-2 p-2 text-sm">
            <ProductImage src={p.image} alt="" icon={null} className="size-8 rounded" imgClassName="p-0.5" />
            <span className="flex-1 truncate">{p.name}</span>
            <span className="text-muted text-xs">{p.reference}</span>
            <IconAction label="Retirer" onClick={() => onChange(valeur.filter((x) => x.id !== p.id))}>
              <X className="size-4" />
            </IconAction>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FormPromo({ p, onDone }: { p: PromotionDto | null; onDone: () => void }) {
  const [f, setF] = useState({
    name: p?.name ?? '',
    description: p?.description ?? '',
    type: (p?.type ?? 'PERCENT') as DiscountType,
    value: p ? String(p.value) : '10',
    startsAt: versSaisie(p?.startsAt ?? new Date().toISOString()),
    endsAt: versSaisie(p?.endsAt ?? dans(14)),
    active: p?.active ?? true,
  });
  const [produits, setProduits] = useState<ProductMini[]>(p?.products ?? []);
  const { pending, run } = useAction();
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.startsAt || !f.endsAt) return toast.error('Nom et dates obligatoires.');
    const corps = {
      ...f,
      value: Number(f.value),
      startsAt: depuisSaisie(f.startsAt),
      endsAt: depuisSaisie(f.endsAt),
      productIds: produits.map((x) => x.id),
    };
    const r = await run(
      () => (p ? adminApi.updatePromotion(p.id, corps) : adminApi.createPromotion(corps)),
      'Promotion enregistrée',
    );
    if (r) onDone();
  };
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Field label="Nom" required className="sm:col-span-2">
        {(x) => (
          <Input
            {...x}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            maxLength={120}
            autoFocus
            placeholder="Soldes d'hiver"
          />
        )}
      </Field>
      <Field label="Type de remise">
        {(x) => (
          <Select
            {...x}
            value={f.type}
            onChange={(e) => setF({ ...f, type: e.target.value as DiscountType })}
          >
            <option value="PERCENT">Pourcentage</option>
            <option value="FIXED">Montant fixe</option>
          </Select>
        )}
      </Field>
      <Field label={f.type === 'PERCENT' ? 'Remise (%)' : 'Remise (montant)'} required>
        {(x) => (
          <Input
            {...x}
            type="number"
            min={0.01}
            max={f.type === 'PERCENT' ? 100 : undefined}
            step="0.01"
            value={f.value}
            onChange={(e) => setF({ ...f, value: e.target.value })}
          />
        )}
      </Field>
      <Field label="Début" required>
        {(x) => (
          <Input
            {...x}
            type="datetime-local"
            value={f.startsAt}
            onChange={(e) => setF({ ...f, startsAt: e.target.value })}
          />
        )}
      </Field>
      <Field label="Fin" required>
        {(x) => (
          <Input
            {...x}
            type="datetime-local"
            value={f.endsAt}
            onChange={(e) => setF({ ...f, endsAt: e.target.value })}
          />
        )}
      </Field>
      <Field label="Description" className="sm:col-span-2">
        {(x) => (
          <Textarea
            {...x}
            rows={2}
            className="min-h-16"
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            maxLength={500}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <p className="mb-2 text-sm font-medium">Produits concernés ({produits.length})</p>
        <ChoixProduits valeur={produits} onChange={setProduits} />
      </div>
      <Checkbox
        label="Active"
        checked={f.active}
        onChange={(e) => setF({ ...f, active: e.target.checked })}
      />
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

function FormCoupon({ c, onDone }: { c: CouponDto | null; onDone: () => void }) {
  const [f, setF] = useState({
    code: c?.code ?? '',
    description: c?.description ?? '',
    type: (c?.type ?? 'PERCENT') as DiscountType,
    value: c ? String(c.value) : '10',
    minOrderAmount: c?.minOrderAmount != null ? String(c.minOrderAmount) : '',
    maxDiscount: c?.maxDiscount != null ? String(c.maxDiscount) : '',
    usageLimit: c?.usageLimit != null ? String(c.usageLimit) : '',
    usageLimitPerUser: c?.usageLimitPerUser != null ? String(c.usageLimitPerUser) : '1',
    startsAt: versSaisie(c?.startsAt),
    endsAt: versSaisie(c?.endsAt),
    active: c?.active ?? true,
  });
  const { pending, run } = useAction();
  const nb = (v: string) => (v.trim() === '' ? null : Number(v));
  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const corps = {
      code: f.code.trim(),
      description: f.description,
      type: f.type,
      value: Number(f.value),
      minOrderAmount: nb(f.minOrderAmount),
      maxDiscount: nb(f.maxDiscount),
      usageLimit: nb(f.usageLimit),
      usageLimitPerUser: nb(f.usageLimitPerUser),
      startsAt: depuisSaisie(f.startsAt),
      endsAt: depuisSaisie(f.endsAt),
      active: f.active,
    };
    const r = await run(
      () => (c ? adminApi.updateCoupon(c.id, corps) : adminApi.createCoupon(corps)),
      'Code promo enregistré',
    );
    if (r) onDone();
  };
  const champ = (
    k: keyof typeof f,
    label: string,
    props: React.ComponentProps<'input'> = {},
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      {(x) => (
        <Input {...x} {...props} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      )}
    </Field>
  );
  return (
    <form onSubmit={envoyer} className="grid gap-4 sm:grid-cols-2">
      {champ(
        'code',
        'Code',
        {
          required: true,
          maxLength: 40,
          className: 'font-mono uppercase',
          autoFocus: true,
          onInput: (e) => (e.currentTarget.value = e.currentTarget.value.toUpperCase()),
        },
        'Lettres, chiffres, _ et -. Insensible à la casse.',
      )}
      {champ('description', 'Description', { maxLength: 255 })}
      <Field label="Type de remise">
        {(x) => (
          <Select
            {...x}
            value={f.type}
            onChange={(e) => setF({ ...f, type: e.target.value as DiscountType })}
          >
            <option value="PERCENT">Pourcentage</option>
            <option value="FIXED">Montant fixe</option>
          </Select>
        )}
      </Field>
      {champ('value', f.type === 'PERCENT' ? 'Remise (%)' : 'Remise (montant)', {
        type: 'number',
        min: 0.01,
        step: '0.01',
        required: true,
      })}
      {champ(
        'minOrderAmount',
        'Montant minimum de commande',
        { type: 'number', min: 0, step: '0.01' },
        'Vide : aucun minimum.',
      )}
      {champ(
        'maxDiscount',
        'Remise maximale',
        { type: 'number', min: 0.01, step: '0.01' },
        'Plafond pour les pourcentages.',
      )}
      {champ('usageLimit', 'Utilisations au total', { type: 'number', min: 1 }, 'Vide : illimité.')}
      {champ(
        'usageLimitPerUser',
        'Utilisations par client',
        { type: 'number', min: 1 },
        'Par compte ou par e-mail.',
      )}
      {champ('startsAt', 'Début', { type: 'datetime-local' }, 'Vide : immédiatement.')}
      {champ('endsAt', 'Fin', { type: 'datetime-local' }, 'Vide : sans limite.')}
      <Checkbox label="Actif" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

export default function PromotionsPage() {
  useTitle('Promotions');
  const [onglet, setOnglet] = useState<'promos' | 'codes'>('promos');
  const promos = useApi(() => adminApi.promotions(), []);
  const codes = useApi(() => adminApi.coupons(), []);
  const [editPromo, setEditPromo] = useState<PromotionDto | null | undefined>(undefined);
  const [editCode, setEditCode] = useState<CouponDto | null | undefined>(undefined);
  const confirmer = useConfirm();

  const supprimer = async (titre: string, fn: () => Promise<void>, ok: () => void) => {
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
      ok();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const courant = onglet === 'promos' ? promos : codes;
  return (
    <div>
      <AdminHeader
        titre="Promotions et codes promo"
        description="Les promotions baissent le prix affiché des produits ; les codes promo s'appliquent au panier."
        actions={
          <Button
            icon={<Plus className="size-4" />}
            onClick={() => (onglet === 'promos' ? setEditPromo(null) : setEditCode(null))}
          >
            {onglet === 'promos' ? 'Nouvelle promotion' : 'Nouveau code'}
          </Button>
        }
      />
      <div className="border-line mb-5 flex gap-1 border-b" role="tablist">
        {(
          [
            ['promos', 'Promotions produits'],
            ['codes', 'Codes promo'],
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
      {courant.error ? (
        <ErrorState error={courant.error} onRetry={courant.reload} />
      ) : courant.loading && !courant.data ? (
        <Spinner />
      ) : onglet === 'promos' ? (
        promos.data?.length === 0 ? (
          <EmptyState titre="Aucune promotion" />
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Promotion</th>
                <th>Remise</th>
                <th>Période</th>
                <th className="text-right">Produits</th>
                <th>Statut</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {promos.data?.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td className="font-semibold text-red-600">{remise(p.type, p.value)}</td>
                  <td className="text-muted">
                    {date(p.startsAt)} → {date(p.endsAt)}
                  </td>
                  <td className="text-right tabular-nums">{p.products.length}</td>
                  <td>
                    <Badge ton={STATUTS[p.status]?.ton}>{STATUTS[p.status]?.l ?? p.status}</Badge>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <IconAction label="Modifier" onClick={() => setEditPromo(p)}>
                        <Pencil className="size-4" />
                      </IconAction>
                      <IconAction
                        label="Supprimer"
                        danger
                        onClick={() =>
                          supprimer(
                            `Supprimer « ${p.name} » ?`,
                            () => adminApi.deletePromotion(p.id),
                            promos.reload,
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
        )
      ) : codes.data?.length === 0 ? (
        <EmptyState titre="Aucun code promo" />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Remise</th>
              <th>Conditions</th>
              <th className="text-right">Utilisations</th>
              <th>Statut</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {codes.data?.map((c) => (
              <tr key={c.id}>
                <td>
                  <span className="font-mono font-semibold">{c.code}</span>
                  {c.description && <span className="text-muted block text-xs">{c.description}</span>}
                </td>
                <td className="font-semibold text-red-600">{remise(c.type, c.value)}</td>
                <td className="text-muted text-xs">
                  {c.minOrderAmount != null && <span className="block">Dès {prix(c.minOrderAmount)}</span>}
                  {c.maxDiscount != null && <span className="block">Plafond {prix(c.maxDiscount)}</span>}
                  {c.endsAt && <span className="block">Jusqu'au {date(c.endsAt)}</span>}
                </td>
                <td className="text-right tabular-nums">
                  {c.usedCount}
                  {c.usageLimit != null ? ` / ${c.usageLimit}` : ''}
                </td>
                <td>
                  <Badge ton={STATUTS[c.status]?.ton}>{STATUTS[c.status]?.l ?? c.status}</Badge>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <IconAction label="Modifier" onClick={() => setEditCode(c)}>
                      <Pencil className="size-4" />
                    </IconAction>
                    <IconAction
                      label="Supprimer"
                      danger
                      onClick={() =>
                        supprimer(
                          `Supprimer le code ${c.code} ?`,
                          () => adminApi.deleteCoupon(c.id),
                          codes.reload,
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
      )}
      <Modal
        open={editPromo !== undefined}
        onClose={() => setEditPromo(undefined)}
        title={editPromo ? 'Modifier la promotion' : 'Nouvelle promotion'}
        size="lg"
      >
        {editPromo !== undefined && (
          <FormPromo
            key={editPromo?.id ?? 'n'}
            p={editPromo}
            onDone={() => {
              setEditPromo(undefined);
              promos.reload();
            }}
          />
        )}
      </Modal>
      <Modal
        open={editCode !== undefined}
        onClose={() => setEditCode(undefined)}
        title={editCode ? 'Modifier le code promo' : 'Nouveau code promo'}
        size="lg"
      >
        {editCode !== undefined && (
          <FormCoupon
            key={editCode?.id ?? 'n'}
            c={editCode}
            onDone={() => {
              setEditCode(undefined);
              codes.reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
