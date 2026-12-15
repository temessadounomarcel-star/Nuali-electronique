import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Price } from './Price';

const texte = (s: string) => (_: string, el: Element | null) =>
  el?.tagName === 'SPAN' && (el.textContent ?? '').replace(/[\u00a0\u202f]/g, ' ') === s;

describe('Price', () => {
  it('affiche prix barré et remise quand une promotion s’applique', () => {
    render(<Price price={1000} finalPrice={850} discountPercent={15} />);
    expect(screen.getByText(texte('850 DH'))).toBeInTheDocument();
    expect(screen.getByText(texte('1 000 DH'))).toHaveClass('line-through');
    expect(screen.getByText('-15%')).toBeInTheDocument();
  });

  it('affiche un seul prix sans promotion', () => {
    render(<Price price={499} finalPrice={499} />);
    expect(screen.getByText(texte('499 DH'))).toBeInTheDocument();
    expect(screen.queryByText(/%/)).toBeNull();
  });
});
