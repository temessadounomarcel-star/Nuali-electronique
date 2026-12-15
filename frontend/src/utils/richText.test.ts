import { describe, expect, it } from 'vitest';
import { analyser } from './richText';

describe('analyser', () => {
  it('reconnaît titres, listes et paragraphes', () => {
    const blocs = analyser('Intro\nsuite\n\n## Titre\n- un\n- deux\nAprès\n\n### Sous');
    expect(blocs).toEqual([
      { t: 'p', texte: 'Intro\nsuite' },
      { t: 'h2', texte: 'Titre' },
      { t: 'ul', items: ['un', 'deux'] },
      { t: 'p', texte: 'Après' },
      { t: 'h3', texte: 'Sous' },
    ]);
  });

  it("n'interprète pas le HTML", () => {
    expect(analyser('<script>alert(1)</script>')).toEqual([{ t: 'p', texte: '<script>alert(1)</script>' }]);
  });
});
