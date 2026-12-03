// L92 — oracle des signes « : ; ? ! » renvoyés en tête de ligne, écrit d'après la spec du lot (revue UX de
// L88 r4, m-g) sans rien reprendre de la transformation de la construction (src/lib/ponctuation-haute.mjs) :
// il ne sait ni quelle espace la construction pose, ni où ; il regarde le rendu.
//
// Dans la page : tout le texte visible de <body> hors <pre> (qui défile), bloc par bloc ; les signes d'un
// code en ligne ne sont pas jugés (une commande reste telle quelle), mais ses glyphes comptent pour la ligne.
// Un signe de ponctuation haute qui n'ouvre pas son bloc est une faute s'il est le premier glyphe de sa
// ligne : le caractère visible qui le précède dans le bloc est sur une ligne au-dessus. Rien n'est jugé
// d'après le texte (l'espace qui précède le signe) : seule la géométrie compte, que le signe ait été séparé
// par une espace, un passage à la ligne du source ou une balise.

export function releverSignesEnTete() {
  const SIGNES = new Set([':', ';', '?', '!']);
  const EXCLUS = 'pre, script, style, noscript, template, svg, textarea';
  const CODE = 'code, kbd, samp';
  const range = document.createRange();
  const blocs = new Map();
  const blocDe = (el) => {
    for (let e = el; e; e = e.parentElement) {
      if (blocs.has(e)) return blocs.get(e);
      const d = getComputedStyle(e).display;
      if (d !== 'inline' && d !== 'contents') { blocs.set(e, e); return e; }
    }
    return document.body;
  };
  // Texte affiché : ni exclu, ni masqué, ni hors écran pour les aides techniques (sr-only, boîte de 1 px).
  const visible = (el) => {
    if (!el || el.closest(EXCLUS) || !el.getClientRects().length) return false;
    const b = el.getBoundingClientRect();
    return getComputedStyle(el).visibility !== 'hidden' && b.width > 1 && b.height > 1;
  };
  // Rectangle du glyphe d'un caractère (le dernier : celui de sa ligne), ou null s'il n'est pas dessiné.
  const glyphe = (n, i) => {
    if (/\s|\u00AD/.test(n.data[i])) return null;
    range.setStart(n, i);
    range.setEnd(n, i + 1);
    return [...range.getClientRects()].filter((r) => r.width > 0.1 && r.height > 0).at(-1) ?? null;
  };
  const faute = (n, i, bloc) => {
    const titre = n.parentElement.closest('h1, h2, h3, h4');
    return {
      vu: `${n.data.slice(Math.max(0, i - 25), i)}|${n.data.slice(i, i + 15)}`.replace(/\s+/g, ' '),
      el: `${(titre ?? n.parentElement).tagName.toLowerCase()} « ${bloc.textContent.trim().replace(/\s+/g, ' ').slice(0, 50)}… »`,
      ilot: Boolean(n.parentElement.closest('astro-island')),
    };
  };
  const out = [];
  // Dernier glyphe dessiné du bloc courant : { bloc, rect }.
  let prec = null;
  const lire = (n) => {
    const bloc = blocDe(n.parentElement);
    const juge = !n.parentElement.closest(CODE);
    if (prec?.bloc !== bloc) prec = null;
    for (let i = 0; i < n.data.length; i++) {
      const r = glyphe(n, i);
      if (!r) continue;
      const aLaLigne = prec && r.top - prec.rect.top >= prec.rect.height / 2;
      if (juge && aLaLigne && SIGNES.has(n.data[i])) out.push(faute(n, i, bloc));
      prec = { bloc, rect: r };
    }
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (visible(n.parentElement)) lire(n);
  return out;
}
