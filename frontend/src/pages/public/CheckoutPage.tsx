import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, Check, Lock, MapPin, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { Summary } from '@/components/cart/Summary';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field';
import { EmptyState, Spinner } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { useApi } from '@/hooks/useApi';
import { useCartQuote } from '@/hooks/useCartQuote';
import { useTitle } from '@/hooks/useTitle';
import { catalogApi, meApi, shopApi } from '@/services/api';
import { messageErreur, probleme } from '@/services/http';
import { useAuth } from '@/store/auth';
import { useCart, versRequete } from '@/store/cart';
import { cn } from '@/utils/cn';
import { prix } from '@/utils/format';
import { schemaEmail, schemaTelephone, vide } from '@/utils/validation';

const schema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est obligatoire.').max(80),
  lastName: z.string().trim().min(1, 'Le nom est obligatoire.').max(80),
  email: schemaEmail,
  phone: schemaTelephone,
  addressLine1: z.string().trim().min(3, "L'adresse est obligatoire.").max(255),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(2, 'La ville est obligatoire.').max(100),
  notes: z.string().trim().max(1000).optional(),
  saveAddress: z.boolean(),
});
type Form = z.input<typeof schema>;

export default function CheckoutPage() {
  useTitle('Commande');
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const client = user && !user.staff;
  const items = useCart((s) => s.items);
  const zones = useApi(() => catalogApi.zones(), []);
  const adresses = useApi(() => (client ? meApi.addresses() : Promise.resolve([])), [client]);
  const [zoneChoisie, setZoneId] = useState<number | null>(null);
  const [saisieCode, setSaisieCode] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  // Mode de livraison : choix explicite, sinon celui de l'adresse par défaut, sinon le premier proposé.
  const adresseDefaut = adresses.data?.find((a) => a.isDefault) ?? adresses.data?.[0];
  const zoneId = zoneChoisie ?? (adresseDefaut?.zoneId && zones.data?.some((z) => z.id === adresseDefaut.zoneId) ? adresseDefaut.zoneId : (zones.data?.[0]?.id ?? null));
  const { quote, loading } = useCartQuote(zoneId, code);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '', addressLine1: '', addressLine2: '', city: '', notes: '', saveAddress: false },
  });

  // Pré-remplissage : identité du compte puis adresse par défaut.
  useEffect(() => {
    if (!client || !user) return;
    const def = adresses.data?.find((a) => a.isDefault) ?? adresses.data?.[0];
    const [prenom, ...reste] = (def?.recipientName ?? '').split(' ');
    reset((v) => ({
      ...v,
      firstName: def ? prenom || user.firstName : user.firstName,
      lastName: def ? reste.join(' ') || user.lastName : user.lastName,
      email: user.email,
      phone: def?.phone ?? user.phone ?? '',
      addressLine1: def?.line1 ?? v.addressLine1,
      addressLine2: def?.line2 ?? v.addressLine2,
      city: def?.city ?? v.city,
    }));
  }, [client, user, adresses.data, reset]);

  if (items.length === 0 && !envoi) {
    return (
      <div className="container-nu py-16">
        <EmptyState titre="Votre panier est vide" action={<ButtonLink to="/catalogue">Voir le catalogue</ButtonLink>} />
      </div>
    );
  }

  const appliquerAdresse = (id: number) => {
    const a = adresses.data?.find((x) => x.id === id);
    if (!a) return;
    const [prenom, ...reste] = a.recipientName.split(' ');
    reset((v) => ({ ...v, firstName: prenom, lastName: reste.join(' ') || v.lastName, phone: a.phone, addressLine1: a.line1, addressLine2: a.line2 ?? '', city: a.city }));
    if (a.zoneId) setZoneId(a.zoneId);
  };

  const commander = handleSubmit(async (f) => {
    if (!zoneId) {
      toast.error('Choisissez un mode de livraison.');
      return;
    }
    const v = schema.parse(f);
    setEnvoi(true);
    try {
      const commande = await shopApi.checkout({
        items: versRequete(useCart.getState().items),
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone: v.phone,
        addressLine1: v.addressLine1,
        addressLine2: vide(v.addressLine2),
        city: v.city,
        zoneId,
        notes: vide(v.notes),
        couponCode: code,
        saveAddress: Boolean(client && v.saveAddress),
      });
      useCart.getState().vider();
      navigate('/commande/confirmation', { replace: true, state: { commande } });
    } catch (e) {
      setEnvoi(false);
      const p = probleme(e);
      if (p.code === 'STOCK_INSUFFISANT' && p.problemes?.length) {
        toast.error(p.problemes.map((x) => `${x.productName} : ${x.available} disponible(s)`).join(' · '), { duration: 8000 });
      } else {
        toast.error(messageErreur(e));
      }
    }
  });

  const coupon = quote?.coupon;
  const bloque = quote?.lines.some((l) => !l.available) ?? false;

  return (
    <div className="container-nu py-10">
      <h1 className="mb-2 text-3xl font-bold">Finaliser la commande</h1>
      {!user && (
        <p className="text-muted mb-6 text-sm">
          Vous avez un compte ?{' '}
          <Link to="/connexion" state={{ from: '/commande' }} className="text-primary-ink font-medium hover:underline">
            Connectez-vous
          </Link>{' '}
          pour suivre vos commandes. Vous pouvez aussi commander sans compte.
        </p>
      )}
      <form onSubmit={commander} className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem]" noValidate>
        <div className="space-y-6">
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <MapPin className="text-primary size-5" /> Coordonnées de livraison
            </h2>
            {client && adresses.data && adresses.data.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {adresses.data.map((a) => (
                  <button key={a.id} type="button" onClick={() => appliquerAdresse(a.id)} className="border-line hover:border-primary rounded-xl border px-3 py-2 text-left text-xs">
                    <span className="block font-semibold">{a.label || a.recipientName}</span>
                    <span className="text-muted">
                      {a.line1}, {a.city}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Prénom" required error={errors.firstName?.message}>
                {(p) => <Input {...p} autoComplete="given-name" {...register('firstName')} />}
              </Field>
              <Field label="Nom" required error={errors.lastName?.message}>
                {(p) => <Input {...p} autoComplete="family-name" {...register('lastName')} />}
              </Field>
              <Field label="E-mail" required error={errors.email?.message} hint="Pour recevoir la confirmation et le suivi.">
                {(p) => <Input {...p} type="email" autoComplete="email" {...register('email')} />}
              </Field>
              <Field label="Téléphone" required error={errors.phone?.message}>
                {(p) => <Input {...p} type="tel" autoComplete="tel" placeholder="06 12 34 56 78" {...register('phone')} />}
              </Field>
              <Field label="Adresse" required error={errors.addressLine1?.message} className="sm:col-span-2">
                {(p) => <Input {...p} autoComplete="address-line1" placeholder="N°, rue, quartier" {...register('addressLine1')} />}
              </Field>
              <Field label="Complément d'adresse" error={errors.addressLine2?.message}>
                {(p) => <Input {...p} autoComplete="address-line2" placeholder="Immeuble, étage…" {...register('addressLine2')} />}
              </Field>
              <Field label="Ville" required error={errors.city?.message}>
                {(p) => <Input {...p} autoComplete="address-level2" {...register('city')} />}
              </Field>
              <Field label="Instructions pour la livraison" error={errors.notes?.message} className="sm:col-span-2">
                {(p) => <Textarea {...p} rows={2} className="min-h-16" {...register('notes')} />}
              </Field>
            </div>
            {client && <Checkbox label="Enregistrer cette adresse dans mon compte" {...register('saveAddress')} />}
          </section>

          <section className="card space-y-3 p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Mode de livraison</h2>
            {zones.loading ? (
              <Spinner />
            ) : (
              <div className="grid gap-2">
                {zones.data?.map((z) => (
                  <label
                    key={z.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors',
                      zoneId === z.id ? 'border-electric bg-electric/5' : 'border-line hover:border-primary/50',
                    )}
                  >
                    <input type="radio" name="zone" className="accent-electric size-4" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} />
                    <span className="flex-1">
                      <span className="block font-medium">{z.name}</span>
                      {z.delayLabel && <span className="text-muted text-xs">{z.delayLabel}</span>}
                    </span>
                    <span className="font-semibold">{Number(z.fee) === 0 ? 'Gratuit' : prix(z.fee)}</span>
                  </label>
                ))}
              </div>
            )}
          </section>

          <section className="card space-y-3 p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Paiement</h2>
            <div className="border-electric bg-electric/5 flex items-center gap-3 rounded-xl border p-4">
              <Banknote className="text-primary size-6" />
              <span className="flex-1">
                <span className="block font-medium">Paiement à la livraison</span>
                <span className="text-muted text-xs">Réglez en espèces à la réception de votre colis.</span>
              </span>
              <Check className="text-primary size-5" />
            </div>
          </section>
        </div>

        <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="card p-5">
            <ul className="max-h-64 space-y-3 overflow-y-auto">
              {items.map((i) => {
                const l = quote?.lines.find((x) => x.variantId === i.variantId);
                return (
                  <li key={i.variantId} className="flex items-center gap-3 text-sm">
                    <span className="relative">
                      <ProductImage src={i.image} alt="" icon={null} className="size-14 rounded-lg" imgClassName="p-1" />
                      <span className="bg-ink absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full text-[0.65rem] font-bold text-white">
                        {i.quantity}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2">{i.name}</span>
                      {l && !l.available && <span className="text-xs text-red-600">{l.message}</span>}
                    </span>
                    <span className="font-medium">{prix(l ? l.lineTotal : i.price * i.quantity)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="card space-y-2 p-5">
            <label htmlFor="coupon" className="flex items-center gap-2 text-sm font-medium">
              <Tag className="size-4" /> Code promo
            </label>
            <div className="flex gap-2">
              <Input id="coupon" value={saisieCode} onChange={(e) => setSaisieCode(e.target.value.toUpperCase())} placeholder="EX. BIENVENUE10" />
              <Button variant="soft" onClick={() => setCode(saisieCode.trim() || null)} disabled={!saisieCode.trim()}>
                Appliquer
              </Button>
            </div>
            {code && coupon && (
              <p className={cn('text-xs', coupon.valid ? 'text-emerald-600' : 'text-red-600')}>
                {coupon.valid ? `Code ${coupon.code} appliqué : -${prix(coupon.discount)}` : (coupon.message ?? 'Code invalide.')}
                {' · '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setCode(null);
                    setSaisieCode('');
                  }}
                >
                  retirer
                </button>
              </p>
            )}
          </div>
          <Summary quote={quote} livraisonConnue={zoneId !== null}>
            <Button type="submit" size="lg" className="w-full" loading={envoi} disabled={loading || bloque || !quote} icon={<Lock className="size-4" />}>
              Confirmer la commande
            </Button>
            <p className="text-muted text-center text-xs">En confirmant, vous acceptez nos conditions de vente.</p>
          </Summary>
        </div>
      </form>
    </div>
  );
}
