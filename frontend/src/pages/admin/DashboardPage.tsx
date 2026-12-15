import { AlertTriangle, Banknote, PackageX, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router';
import { SalesChart } from '@/components/admin/SalesChart';
import { AdminHeader, Card, StatTile } from '@/components/admin/ui';
import { Badge, ErrorState, Skeleton } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { usePermission } from '@/routes/permissions';
import { adminApi } from '@/services/admin';
import { useAuth } from '@/store/auth';
import { dateHeure, prix, tonStatut } from '@/utils/format';

const n = new Intl.NumberFormat('fr-FR');

export default function DashboardPage() {
  useTitle('Tableau de bord');
  const user = useAuth((s) => s.user);
  const { data, error, loading, reload } = useApi(() => adminApi.dashboard(), []);
  const commandes = usePermission('ORDER_MANAGE');
  const stocks = usePermission('STOCK_MANAGE');

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    );
  }
  const k = data.kpis;
  const maxStatut = Math.max(1, ...data.statusCounts.map((s) => s.count));

  return (
    <div className="space-y-6">
      <AdminHeader
        titre={`Bonjour ${user?.firstName ?? ''}`}
        description="Activité de la boutique sur les 30 derniers jours."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Chiffre d'affaires (30 j)"
          valeur={prix(k.revenue30d)}
          detail={`${prix(k.revenueCollected)} encaissés au total`}
          icon={<TrendingUp className="size-5" />}
        />
        <StatTile
          label="Commandes (30 j)"
          valeur={n.format(k.orders30d)}
          detail={`${n.format(k.ordersTotal)} au total`}
          icon={<ShoppingBag className="size-5" />}
        />
        <StatTile
          label="À traiter"
          valeur={n.format(k.pendingOrders)}
          detail="commandes en attente"
          icon={<Banknote className="size-5" />}
          ton={k.pendingOrders > 0 ? 'alerte' : 'neutre'}
        />
        <StatTile
          label="Clients"
          valeur={n.format(k.customers)}
          detail={`${n.format(k.activeProducts)} / ${n.format(k.products)} produits en ligne`}
          icon={<Users className="size-5" />}
        />
      </div>

      {(k.outOfStock > 0 || k.lowStock > 0) && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <AlertTriangle className="size-5 text-amber-600" />
          <span className="flex-1">
            <strong>{k.outOfStock}</strong> variante(s) en rupture et <strong>{k.lowStock}</strong> en stock
            faible.
          </span>
          {stocks && (
            <Link to="/admin/stocks" className="text-primary-ink font-medium hover:underline">
              Gérer les stocks
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card titre="Chiffre d'affaires quotidien">
          <SalesChart data={data.sales} />
        </Card>
        <Card titre="Commandes par statut">
          <ul className="space-y-3">
            {data.statusCounts.map((s) => (
              <li key={s.status}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="font-semibold tabular-nums">{s.count}</span>
                </div>
                <div className="bg-soft h-2 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full bg-[var(--nu-primary)]"
                    style={{ width: `${(s.count / maxStatut) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          titre="Dernières commandes"
          actions={
            commandes && (
              <Link to="/admin/commandes" className="text-primary-ink text-sm hover:underline">
                Tout voir
              </Link>
            )
          }
        >
          {data.recentOrders.length === 0 ? (
            <p className="text-muted text-sm">Aucune commande pour le moment.</p>
          ) : (
            <ul className="divide-y divide-[var(--nu-line)]">
              {data.recentOrders.map((o) => {
                const contenu = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{o.orderNumber}</span>
                      <span className="text-muted block truncate text-xs">
                        {o.customerName} · {dateHeure(o.createdAt)}
                      </span>
                    </span>
                    <Badge ton={tonStatut[o.status]}>{o.statusLabel}</Badge>
                    <span className="w-24 text-right font-semibold tabular-nums">{prix(o.total)}</span>
                  </>
                );
                return (
                  <li key={o.id}>
                    {commandes ? (
                      <Link
                        to={`/admin/commandes/${o.id}`}
                        className="hover:bg-soft -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm"
                      >
                        {contenu}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 py-2.5 text-sm">{contenu}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card titre="Meilleures ventes (30 j)">
          {data.topProducts.length === 0 ? (
            <p className="text-muted flex items-center gap-2 text-sm">
              <PackageX className="size-4" /> Aucune vente sur la période.
            </p>
          ) : (
            <ol className="space-y-3">
              {data.topProducts.map((p, i) => (
                <li key={p.productId} className="flex items-center gap-3 text-sm">
                  <span className="bg-soft flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="text-muted tabular-nums">{p.quantity} vendus</span>
                  <span className="w-24 text-right font-semibold tabular-nums">{prix(p.amount)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
