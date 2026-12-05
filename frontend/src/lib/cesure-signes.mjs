// L88 (revue r3, m-a-bis) — signes renvoyés seuls sur une ligne : relevé pour src/lib/cesure.mjs, qui les
// pose. Mesures du rendu partagées avec lui (rectsDe).

import { ALNUM, ESPACE, SHY, bornesDeNom } from './cesure-texte.mjs';

// Éléments dont le texte n'est jamais touché.
export const EXCLUS = 'code, pre, kbd, samp, script, style, noscript, template, svg, textarea, [aria-hidden="true"]';

// Rectangles non vides du caractère i du nœud ; le dernier dit sa ligne (Chromium rattache parfois le trait
// qu'il dessine au caractère suivant).
export function rectsDe(range, node, i) {
  range.setStart(node, i);
  range.setEnd(node, i + 1);
  return [...range.getClientRects()].filter((x) => x.width > 0.1 || x.height > 0);
}

// Signes renvoyés seuls sur une ligne (revue r3, m-a-bis). Une unité est ce qu'aucune espace sécable ne
// sépare, d'un nœud à l'autre d'un même bloc, insécables et code en ligne compris (« « Réinitialiser », »,
// « <code>~/.claude/skills/</code>, », « --dry-run »). Si un de ses morceaux de ligne n'a ni lettre ni
// chiffre :
//   - signes de tête d'un mot de code (« -- | dry-run », « - | -dry-run », « ? | qa=1 ») : collés au
//     caractère qui suit (`colles`) ;
//   - signe après un nom de code (« ~/.claude/skills/ | , », « opcode | *). ») : le nom reçoit des <wbr> à
//     ses bornes naturelles (`bornes`), la ligne se coupe alors avant son dernier morceau ; sans borne,
//     ses signes de fin restent collés à ses dernières lettres (`colles`) ;
//   - ailleurs (« Réinitialiser | », », « « | Réinitialiser ») : rendu comme un bloc coupé de force à cet
//     endroit (`blocs`), traité comme les autres — mot césuré, ou signe de tête collé.
// Rien dans un îlot Vue, rien dans un <pre>.
const HORS_UNITES = 'pre, script, style, noscript, template, svg, textarea, [data-cesure-copie]';
const CODE = 'code, kbd, samp';
// Longueur au-delà de laquelle un morceau insécable risquerait de dépasser la ligne.
const COLLE_MAX = 16;

const alnum = (m) => ALNUM.test(m.c);
const enCode = (m) => Boolean(m.n.parentElement.closest(CODE));
const rectDe = (range, m) => rectsDe(range, m.n, m.i).at(-1);

// Débuts de ligne d'une unité (indices dans u, 0 et u.length compris), ou null si elle tient sur une ligne.
function lignesDeLUnite(u, range) {
  const [a, z] = [rectDe(range, u[0]), rectDe(range, u.at(-1))];
  if (!a || !z || z.top - a.top < a.height / 2) return null;
  const sauts = [];
  let prec = a;
  for (let j = 1; j < u.length; j++) {
    const r = rectDe(range, u[j]);
    if (!r) continue;
    if (r.top - prec.top >= prec.height / 2) sauts.push(j);
    prec = r;
  }
  return [0, ...sauts, u.length];
}

// Signes de tête seuls sur leur ligne, jusqu'au premier caractère qui porte une lettre ou un chiffre (en u[j]).
function signesDeTete(u, j, out) {
  const premier = u.slice(j).find(alnum);
  if (enCode(premier)) {
    let d = premier.i;
    while (d > 0 && !ALNUM.test(premier.n.data[d - 1]) && !/\s/.test(premier.n.data[d - 1])) d--;
    if (d < premier.i && !premier.n.parentElement.hasAttribute('data-cesure-colle')) {
      out.colles.push({ node: premier.n, debut: d, fin: premier.i + String.fromCodePoint(premier.n.data.codePointAt(premier.i)).length });
    }
    return;
  }
  const tete = u[0];
  if (u[j].n !== tete.n || tete.n.parentElement.closest(EXCLUS)) return;
  let f = u[j].i;
  while (f < tete.n.data.length && !ESPACE.test(tete.n.data[f])) f++;
  out.blocs.push({ node: tete.n, bloc: { debut: tete.i, texte: tete.n.data.slice(tete.i, f), coupure: u[j].i } });
}

// Nom de code [d, f) du nœud n suivi d'un signe seul sur sa ligne (dernière lettre ou chiffre en i).
function signeApresCode(n, i, d, out) {
  let f = i;
  while (f < n.data.length && !/\s/.test(n.data[f])) f++;
  const bornes = bornesDeNom(n.data.slice(d, f));
  if (bornes.length) out.bornes.push({ node: n, debut: d, fin: f, bornes });
  else if (!n.parentElement.hasAttribute('data-cesure-colle')) {
    // Rien où couper le nom (« *.test | .* ») : ses signes de fin restent collés à sa dernière suite de
    // lettres et de chiffres — au nom entier si rien ne la précède, à sa dernière lettre si elle est longue.
    let g = i;
    while (g > d && ALNUM.test(n.data[g - 1])) g--;
    if (!ALNUM.test(n.data.slice(d, g))) g = d;
    if (f - g > COLLE_MAX) g = i;
    if (i + 1 < f) out.colles.push({ node: n, debut: g, fin: f });
  }
}

// Signe après un mot, seul sur la ligne qui commence en u[j] : le dernier caractère à lettre ou chiffre avant
// la coupure dit quoi couper.
function signeApresMot(u, j, out) {
  const dernier = u.slice(0, j).findLast(alnum);
  const { n, i } = dernier;
  let d = i;
  while (d > 0 && !/\s/.test(n.data[d - 1])) d--;
  if (enCode(dernier)) {
    signeApresCode(n, i, d, out);
    return;
  }
  const el = n.parentElement;
  if (el.closest(EXCLUS) && !el.closest('[data-cesure-vu]')) return;
  let f = i;
  while (f < n.data.length && !ESPACE.test(n.data[f])) f++;
  out.blocs.push({ node: n, bloc: { debut: d, texte: n.data.slice(d, f), coupure: u[j].n === n ? u[j].i : n.data.length } });
}

function jugerUnite(u, range, out) {
  if (u.length < 2 || !u.some(alnum) || u.every(alnum)) return;
  if (u[0].n.parentElement.closest('astro-island')) return;
  const lignes = lignesDeLUnite(u, range);
  if (!lignes) return;
  const s = lignes.findIndex((l, x) => x + 1 < lignes.length && !u.slice(l, lignes[x + 1]).some(alnum));
  if (s < 0) return;
  if (s === 0) signesDeTete(u, lignes[1], out);
  else signeApresMot(u, lignes[s], out);
}

// Élément visible (mémorisé par élément le temps d'une passe).
function visibilite() {
  const vus = new Map();
  return (el) => {
    if (!vus.has(el)) {
      const b = el.getBoundingClientRect();
      vus.set(el, el.getClientRects().length > 0 && b.width > 1 && b.height > 1);
    }
    return vus.get(el);
  };
}

// Bloc (ancêtre ni inline ni contents) d'un élément, mémorisé pour chaque élément du chemin.
function blocsDeMiseEnPage() {
  const blocs = new Map();
  return (el) => {
    const chemin = [];
    let b = document.body;
    for (let e = el; e; e = e.parentElement) {
      if (blocs.has(e)) { b = blocs.get(e); break; }
      chemin.push(e);
      const d = getComputedStyle(e).display;
      if (d !== 'inline' && d !== 'contents') { b = e; break; }
    }
    for (const e of chemin) blocs.set(e, b);
    return b;
  };
}

export function signesSeuls(racine, range) {
  const out = { blocs: [], colles: [], bornes: [] };
  const visible = visibilite();
  const blocDe = blocsDeMiseEnPage();
  let unite = [];
  let blocPrec = null;
  const clore = () => {
    jugerUnite(unite, range, out);
    unite = [];
  };
  const walker = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || el.closest(HORS_UNITES) || !visible(el)) { clore(); continue; }
    const bloc = blocDe(el);
    if (bloc !== blocPrec) clore();
    blocPrec = bloc;
    for (let i = 0; i < n.data.length; i++) {
      const c = n.data[i];
      if (ESPACE.test(c)) clore();
      else if (c !== SHY) unite.push({ n, i, c });
    }
  }
  clore();
  return out;
}

