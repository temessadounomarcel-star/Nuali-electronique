export type Bloc = { t: 'h2' | 'h3' | 'p'; texte: string } | { t: 'ul'; items: string[] };

/**
 * Découpe un texte simple en blocs : « ## Titre », « ### Sous-titre », « - élément » (ou « * »),
 * paragraphes séparés par une ligne vide. Aucun HTML n'est interprété : tout est rendu comme texte.
 */
export function analyser(source: string): Bloc[] {
  const blocs: Bloc[] = [];
  let para: string[] = [];
  let liste: string[] | null = null;
  const fermer = () => {
    if (para.length) blocs.push({ t: 'p', texte: para.join('\n') });
    if (liste) blocs.push({ t: 'ul', items: liste });
    para = [];
    liste = null;
  };
  for (const brute of source.replace(/\r\n?/g, '\n').split('\n')) {
    const ligne = brute.trim();
    const item = /^[-*•]\s+(.*)$/.exec(ligne);
    const titre = /^(#{2,3})\s+(.*)$/.exec(ligne);
    if (!ligne) {
      fermer();
    } else if (titre) {
      fermer();
      blocs.push({ t: titre[1].length === 2 ? 'h2' : 'h3', texte: titre[2] });
    } else if (item) {
      if (para.length) fermer();
      (liste ??= []).push(item[1]);
    } else {
      if (liste) fermer();
      para.push(ligne);
    }
  }
  fermer();
  return blocs;
}
