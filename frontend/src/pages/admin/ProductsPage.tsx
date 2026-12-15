import { Eye, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { AdminHeader, FilterBar, IconAction, Table, Toggle } from '@/components/admin/ui';
import { ButtonLink } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/confirm';
import { Input, Select } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { ProductImage } from '@/components/ui/media';
import { Pagination } from '@/components/ui/Pagination';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { useTitle } from '@/hooks/useTitle';
import { adminApi } from '@/services/admin';
import { messageErreur } from '@/services/http';
import { aplatir } from '@/utils/categories';
import { prix } from '@/utils/format';

export default function ProductsPage() {
  useTitle('Produits');
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [active, setActive] = useState('');
  const [sort, setSort] = useState('recent');
  const [page, setPage] = useState(0);
  const terme = useDebounce(q, 300);
  const confirmer = useConfirm();
  const categories = useApi(() => adminApi.categories(), []);
  const marques = useApi(() => adminApi.brands(), []);
  const { data, error, loading, reload, setData } = useApi(
    () =>
      adminApi.products({
        q: terme || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        brandId: brandId ? Number(brandId) : undefined,
        active: active === '' ? undefined : active === 'true',
        sort,
        page,
        size: 20,
      }),
    [terme, categoryId, brandId, active, sort, page],
  );

  const filtre =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(0);
    };

  const basculer = async (id: number, actif: boolean) => {
    try {
      const r = await adminApi.activateProduct(id, actif);
      if (data)
        setData({
          ...data,
          content: data.content.map((p) => (p.id === id ? { ...p, active: r.active } : p)),
        });
      toast.success(actif ? 'Produit publié' : 'Produit masqué de la boutique');
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  const supprimer = async (id: number, nom: string) => {
    if (
      !(await confirmer({
        titre: 'Supprimer ce produit ?',
        message: `« ${nom} ». S'il a déjà été commandé, il sera désactivé au lieu d'être supprimé.`,
        danger: true,
        confirmer: 'Supprimer',
      }))
    )
      return;
    try {
      const r = await adminApi.deleteProduct(id);
      toast.success(r.deleted ? 'Produit supprimé' : 'Produit déjà commandé : il a été désactivé.');
      reload();
    } catch (e) {
      toast.error(messageErreur(e));
    }
  };

  return (
    <div>
      <AdminHeader
        titre="Produits"
        description={data ? `${data.totalElements} produit(s)` : undefined}
        actions={
          <ButtonLink to="/admin/produits/nouveau" icon={<Plus className="size-4" />}>
            Nouveau produit
          </ButtonLink>
        }
      />
      <FilterBar>
        <div className="relative">
          <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            value={q}
            onChange={(e) => filtre(setQ)(e.target.value)}
            placeholder="Nom, référence, SKU…"
            className="pl-9"
            aria-label="Rechercher"
          />
        </div>
        <Select
          value={categoryId}
          onChange={(e) => filtre(setCategoryId)(e.target.value)}
          aria-label="Catégorie"
        >
          <option value="">Toutes les catégories</option>
          {aplatir(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {'  '.repeat(c.niveau)}
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={brandId} onChange={(e) => filtre(setBrandId)(e.target.value)} aria-label="Marque">
          <option value="">Toutes les marques</option>
          {marques.data?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select value={active} onChange={(e) => filtre(setActive)(e.target.value)} aria-label="Statut">
          <option value="">Tous les statuts</option>
          <option value="true">En ligne</option>
          <option value="false">Masqués</option>
        </Select>
        <Select value={sort} onChange={(e) => filtre(setSort)(e.target.value)} aria-label="Tri">
          <option value="recent">Derniers modifiés</option>
          <option value="name">Nom</option>
          <option value="price_asc">Prix croissant</option>
          <option value="price_desc">Prix décroissant</option>
          <option value="sales">Plus vendus</option>
        </Select>
      </FilterBar>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !data ? (
        <Spinner />
      ) : data?.content.length === 0 ? (
        <EmptyState titre="Aucun produit" texte="Créez votre premier produit ou modifiez les filtres." />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <th>Produit</th>
                <th>Catégorie</th>
                <th className="text-right">Prix</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Ventes</th>
                <th>En ligne</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data?.content.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={p.image}
                        alt=""
                        icon={null}
                        className="size-11 shrink-0 rounded-lg"
                        imgClassName="p-1"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/admin/produits/${p.id}`}
                          className="hover:text-primary-ink flex items-center gap-1 font-medium"
                        >
                          {p.featured && (
                            <Star
                              className="size-3.5 shrink-0 fill-amber-400 text-amber-400"
                              aria-label="Mis en avant"
                            />
                          )}
                          <span className="truncate">{p.name}</span>
                        </Link>
                        <p className="text-muted text-xs">
                          {p.reference}
                          {p.brand ? ` · ${p.brand}` : ''}
                          {p.variantCount > 1 ? ` · ${p.variantCount} variantes` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="text-muted">{p.category}</td>
                  <td className="text-right font-medium tabular-nums">{prix(p.price)}</td>
                  <td className="text-right">
                    <Badge
                      ton={
                        p.stockStatus === 'OUT' ? 'danger' : p.stockStatus === 'LOW' ? 'warning' : 'success'
                      }
                    >
                      {p.stock}
                    </Badge>
                  </td>
                  <td className="text-right tabular-nums">{p.soldCount}</td>
                  <td>
                    <Toggle
                      checked={p.active}
                      onChange={(v) => basculer(p.id, v)}
                      label={p.active ? 'Masquer de la boutique' : 'Publier'}
                    />
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      {p.active && (
                        <a
                          href={`/produit/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-muted hover:text-primary-ink hover:bg-soft rounded-lg p-1.5"
                          title="Voir en boutique"
                          aria-label="Voir en boutique"
                        >
                          <Eye className="size-4" />
                        </a>
                      )}
                      <Link
                        to={`/admin/produits/${p.id}`}
                        className="text-muted hover:text-primary-ink hover:bg-soft rounded-lg p-1.5"
                        title="Modifier"
                        aria-label="Modifier"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      <IconAction label="Supprimer" danger onClick={() => supprimer(p.id, p.name)}>
                        <Trash2 className="size-4" />
                      </IconAction>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          {data && (
            <Pagination className="mt-6" page={data.page} totalPages={data.totalPages} onChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}
