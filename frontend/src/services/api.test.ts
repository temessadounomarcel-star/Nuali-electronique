import { describe, expect, it } from 'vitest';
import { productSearchParams } from './api';

describe('recherche catalogue', () => {
  it('sérialise marques répétées et caractéristiques en attr.<code>, sans valeurs vides', () => {
    const sp = productSearchParams({
      q: 'pc',
      brand: ['dell', 'hp'],
      attrs: { ram: ['8 Go', '16 Go'] },
      minPrice: undefined,
      inStock: true,
      page: 0,
    });
    expect(sp.getAll('brand')).toEqual(['dell', 'hp']);
    expect(sp.getAll('attr.ram')).toEqual(['8 Go', '16 Go']);
    expect(sp.get('q')).toBe('pc');
    expect(sp.get('inStock')).toBe('true');
    expect(sp.get('page')).toBe('0');
    expect(sp.has('minPrice')).toBe(false);
  });
});
