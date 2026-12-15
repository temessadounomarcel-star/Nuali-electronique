import { beforeEach, describe, expect, it } from 'vitest';
import { fusionnerPaniers, nombreArticles, useCart, versRequete, type CartEntry } from './cart';

const article = (variantId: number, quantity = 1): CartEntry => ({
  variantId,
  quantity,
  slug: `p${variantId}`,
  name: `Produit ${variantId}`,
  variantName: 'Standard',
  image: null,
  price: 100,
});

describe('panier', () => {
  beforeEach(() => useCart.setState({ items: [], max: 10 }));

  it('cumule les quantités et respecte le plafond par article', () => {
    expect(useCart.getState().ajouter(article(1, 4))).toBe(4);
    expect(useCart.getState().ajouter(article(1, 4))).toBe(4);
    expect(useCart.getState().ajouter(article(1, 4))).toBe(2);
    expect(useCart.getState().ajouter(article(1))).toBe(0);
    expect(useCart.getState().items).toHaveLength(1);
    expect(useCart.getState().items[0].quantity).toBe(10);
  });

  it('borne les quantités saisies et retire les lignes', () => {
    useCart.getState().ajouter(article(1));
    useCart.getState().ajouter(article(2, 3));
    useCart.getState().setQuantite(1, 0);
    useCart.getState().setQuantite(2, 99);
    expect(useCart.getState().items.map((i) => i.quantity)).toEqual([1, 10]);
    useCart.getState().retirer(1);
    expect(versRequete(useCart.getState().items)).toEqual([{ variantId: 2, quantity: 10 }]);
    expect(nombreArticles(useCart.getState().items)).toBe(10);
  });

  it('reporte les informations du serveur (prix, quantité disponible)', () => {
    useCart.getState().ajouter(article(1, 5));
    useCart.getState().synchroniser([
      {
        variantId: 1,
        productId: 9,
        productSlug: 'nouveau-slug',
        productName: 'Nom à jour',
        variantName: 'Noir',
        sku: null,
        image: '/uploads/x.webp',
        unitPrice: 80,
        originalPrice: 100,
        quantity: 2,
        requestedQuantity: 5,
        maxQuantity: 2,
        lineTotal: 160,
        available: true,
        message: null,
      },
    ]);
    expect(useCart.getState().items[0]).toMatchObject({
      quantity: 2,
      price: 80,
      name: 'Nom à jour',
      slug: 'nouveau-slug',
      image: '/uploads/x.webp',
    });
  });

  it('fusionne panier local et panier enregistré sans additionner', () => {
    expect(
      fusionnerPaniers(
        [
          { variantId: 1, quantity: 2 },
          { variantId: 3, quantity: 1 },
        ],
        [
          { variantId: 1, quantity: 5 },
          { variantId: 2, quantity: 1 },
        ],
      ),
    ).toEqual([
      { variantId: 1, quantity: 5 },
      { variantId: 2, quantity: 1 },
      { variantId: 3, quantity: 1 },
    ]);
  });
});
