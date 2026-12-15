import { describe, expect, it } from 'vitest';
import { aPermission } from './permissions';

describe('permissions', () => {
  it('accorde si au moins une permission requise est détenue', () => {
    expect(aPermission(['STOCK_MANAGE', 'DASHBOARD_VIEW'], 'ORDER_MANAGE', 'STOCK_MANAGE')).toBe(true);
    expect(aPermission(['STOCK_MANAGE'], 'ORDER_MANAGE')).toBe(false);
    expect(aPermission(undefined, 'ORDER_MANAGE')).toBe(false);
    expect(aPermission([])).toBe(true);
  });
});
