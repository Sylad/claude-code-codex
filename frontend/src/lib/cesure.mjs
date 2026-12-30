// L88 (WCAG 1.4.10, revue UX de L87) — un mot qui ne tient pas sur sa ligne se coupe avec un trait d'union,
// ou à sa ponctuation si c'est un nom ; les autres mots ne sont jamais coupés.
//
// La règle globale `overflow-wrap: anywhere` (L8, global.css) évite le défilement latéral à 320 px et texte
// 200 %, mais coupe sans trait le mot plus large que sa ligne (« chang|é », « vérific|ation »). Ce script
// repère ces seuls mots (coupés ailleurs qu'après un trait d'union écrit) et :
//   - un mot (lettres, apostrophes, traits d'union) : il l'enveloppe dans un <span data-cesure>, seul en
//     `hyphens: auto` (global.css, avec au moins 3 lettres de chaque côté de la coupure) ; ses voisins qui
//     tiennent ne sont jamais césurés (revue r1 de L88, M1) ;
//   - un nom ou un identifiant (« alexgreensh/token-optimizer », « (NousResearch) », « postInitSQL »,
//     « warhammer40k ») : il y pose des <wbr> à ses bornes naturelles — après / _ . , avant « ( », entre
//     minuscule et majuscule, entre lettres et chiffres (3 caractères au moins de chaque côté) — pour qu'il
//     se coupe à sa ponctuation et non à une lettre (M3) ; un morceau encore trop large est ensuite traité
//     comme un mot, et un nom que rien ne coupe reçoit un trait à une frontière de syllabe (revue r2, M3-bis) ;
//   - une ponctuation renvoyée seule à la ligne (« , utiliser », « ) », « -- » d'une option) : le mot qui la
//     porte est coupé plus tôt, ou la ponctuation de tête collée au caractère qui suit (revue r2, m-a) ;
//     la règle vaut pour tout ce que des insécables soudent (« Réinitialiser | », ») et pour le code en
//     ligne, seul endroit où le script y touche : les signes de tête d'un mot de code (« -- » d'une option)
//     restent collés au caractère qui suit, et un nom de code suivi d'un signe se coupe à sa ponctuation
//     (« ~/.claude/|skills/, ») plutôt que de renvoyer le signe seul à la ligne (revue r3, m-a-bis) ;
//   - un tiret collé au mot qui le précède (« solved—now ») : la ligne se coupe après le tiret, jamais avant
//     (le tiret reste collé à la dernière lettre du mot), et le mot n'est pas césuré pour autant (L121).
// Rien n'est écrit dans le texte (aucun U+00AD) : le texte copié et le nom accessible restent ceux de la
// page (m1). Dans un îlot Vue, qui réécrit son DOM, on ne touche pas aux nœuds : l'élément reçoit
// l'attribut data-cesure (Vue ne réécrit pas un attribut qu'il ne gère pas) ; si le mot reste coupé sans trait
// (navigateur sans dictionnaire de césure, L92), l'îlot une fois hydraté reçoit le même repli qu'ailleurs.
// Au réglage normal, aucun mot ne déborde : rien n'est posé, le rendu ne change pas.
//
// Recalcul à chaque changement de taille du <body> (largeur de fenêtre, taille du texte, contenu filtré
// par un catalogue, <details> ouvert) et après chaque navigation interne (transitions Astro) ; tout ce qui
// a été posé est défait avant chaque calcul.
// Mesure : tests/l88-cesure*.e2e.test.mjs (oracle indépendant : tests/lib/coupures.mjs).
// Règles sur le texte seul : cesure-texte.mjs ; relevé des signes seuls sur une ligne : cesure-signes.mjs.

import {
  ALNUM, APRES_PERMIS, CAMEL, ELISION, INSECABLE, LETTRE, MOT, NOMBRE, NOMBRE_SEUL, SHY, TIRET,
  bornesDeNom, finDeTexte, positionDeRepli, sansBords,
} from './cesure-texte.mjs';
import { EXCLUS, rectsDe, signesSeuls } from './cesure-signes.mjs';

function surPlusieursLignes(rects) {
  let premier = null;
  for (const r of rects) {
    if (r.width <= 0.5) continue;
    if (!premier) premier = r;
    else if (r.top - premier.top >= premier.height / 2) return true;
  }
  return false;
}

// Première coupure fautive du bloc [debut, fin), ou -1 :
//   - une ligne ouverte ailleurs qu'à une coupure permise, au milieu des lettres et chiffres du bloc. Une
//     coupure de césure (dictionnaire ou U+00AD) est permise : Chromium y dessine un trait, qu'il rattache à
//     la dernière lettre de la ligne (un second rectangle sur la même ligne) ; un U+00AD dont le trait n'est
//     pas dessiné (largeur nulle) n'en est pas une (revue r3, M3-ter) ;
//   - toute coupure, même permise, qui laisse un morceau du bloc sans lettre ni chiffre : « , » ou « ) »
//     seuls en début de ligne, « / » seul en fin de ligne (revue r2, m-a).
function coupeDeForce(range, node, debut, fin) {
  const texte = node.data;
  const lignes = [];
  let haut = null;
  let traitAvant = false;
  let dessineAvant = false;
  for (let i = debut; i < fin; i++) {
    const rects = rectsDe(range, node, i);
    const r = rects.at(-1);
    if (!r) continue;
    if (haut !== null && r.top - haut >= r.height / 2) {
      const permise = traitAvant || APRES_PERMIS.test(texte[i - 1]) || (texte[i - 1] === SHY && dessineAvant);
      lignes.push({ i, permise });
    }
    haut = r.top;
    traitAvant = rects.length > 1 && Math.abs(rects[0].top - r.top) < r.height / 2;
    dessineAvant = rects.some((x) => x.width > 0.1);
  }
  const bornes = [debut, ...lignes.map((l) => l.i), fin];
  // Une suite de signes (« »…). ») n'a aucun mot à couper.
  if (!ALNUM.test(texte.slice(debut, fin))) return -1;
  for (let k = 0; k < lignes.length; k++) {
    const { i, permise } = lignes[k];
    if (!permise) return i;
    if (!ALNUM.test(texte.slice(bornes[k], i)) || !ALNUM.test(texte.slice(i, bornes[k + 2]))) return i;
  }
  return -1;
}

// Blocs (suites sans espace) coupés de force, par nœud de texte. Le texte visible d'un mot doublé (repli,
// plus bas) est masqué aux aides techniques mais compte ; sa copie pour elles ne compte pas.
function texteAMesurer(n) {
  const el = n.parentElement;
  if (!el || el.closest('[data-cesure-copie]')) return false;
  if (el.closest('[data-cesure-vu]')) return !el.closest('code, pre, kbd, samp');
  return !el.closest(EXCLUS);
}

// Blocs du nœud de texte n coupés de force (le nœud est déjà sur plusieurs lignes).
function blocsDuNoeud(n, range) {
  const blocs = [];
  for (const b of n.data.matchAll(/\S{2,}/g)) {
    range.setStart(n, b.index);
    range.setEnd(n, b.index + b[0].length);
    if (!surPlusieursLignes(range.getClientRects())) continue;
    const k = coupeDeForce(range, n, b.index, b.index + b[0].length);
    if (k >= 0) blocs.push({ debut: b.index, texte: b[0], coupure: k });
  }
  return blocs;
}

// Ajoute le bloc `p.bloc` du nœud `p.node`, sauf s'il y est déjà.
function ajouterBloc(out, p) {
  const deja = out.find((o) => o.node === p.node);
  if (!deja) out.push({ node: p.node, blocs: [p.bloc] });
  else if (!deja.blocs.some((b) => b.debut === p.bloc.debut)) deja.blocs.push(p.bloc);
}

function blocsCoupes(racine, range, signes = []) {
  const out = [];
  const walker = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (texteAMesurer(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.data.length < 2) continue;
    range.selectNodeContents(n);
    if (!surPlusieursLignes(range.getClientRects())) continue;
    const blocs = blocsDuNoeud(n, range);
    if (blocs.length) out.push({ node: n, blocs });
  }
  // Ponctuation renvoyée seule à la ligne quand elle est dans le nœud qui suit le mot (« <a>…/evatosorus</a>. »,
  // « <span>comprendre</span>, ») : le mot est coupé « de force » à sa fin (revue r2, m-a).
  for (const p of [...ponctuationsOrphelines(racine, range), ...signes]) ajouterBloc(out, p);
  for (const o of out) o.blocs.sort((a, b) => a.debut - b.debut);
  return out;
}

// Nœuds de texte qui commencent une ligne par de la ponctuation seule (« . », « , », « ). ») collée au mot
// du nœud de texte précédent, lui-même resté sur la ligne d'avant.
function ponctuationsOrphelines(racine, range) {
  const out = [];
  const walker = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(`${EXCLUS}, [data-cesure-copie]`) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let prec = null;
  for (let n = walker.nextNode(); n; prec = n, n = walker.nextNode()) {
    if (!prec || !n.data) continue;
    const tete = /^[^\s\p{L}\p{N}]+(?=\s|$)/u.exec(n.data);
    const m = finDeTexte(prec.data);
    if (!tete || !m || !ALNUM.test(m.texte)) continue;
    if (prec.parentElement?.closest('[data-cesure-vu]')) continue;
    range.setStart(prec, prec.data.length - 1);
    range.setEnd(prec, prec.data.length);
    const a = [...range.getClientRects()].at(-1);
    range.setStart(n, 0);
    range.setEnd(n, 1);
    const b = [...range.getClientRects()].at(-1);
    if (!a || !b || b.top - a.top < a.height / 2) continue;
    out.push({ node: prec, bloc: { debut: m.index, texte: m.texte, coupure: prec.data.length } });
  }
  return out;
}

// Pose dans le code en ligne ce que `signesSeuls` a relevé, du dernier au premier de chaque nœud (les
// positions des précédents restent valables) ; deux gestes qui se chevauchent : le second attend la passe
// suivante.
function poserDansLeCode({ colles, bornes }) {
  const gestes = [
    ...colles.map((c) => ({ ...c, fabrique: colle })),
    ...bornes.map((b) => ({ ...b, fabrique: decoupe(b.bornes) })),
  ];
  const parNoeud = new Map();
  for (const g of gestes) parNoeud.set(g.node, [...(parNoeud.get(g.node) ?? []), g]);
  for (const [node, liste] of parNoeud) {
    let limite = Infinity;
    for (const g of liste.sort((a, b) => b.debut - a.debut)) {
      if (g.fin > limite) continue;
      remplacer(node, g.debut, g.fin, g.fabrique);
      limite = g.debut;
    }
  }
}

// Ce qui a été posé, défait dans l'ordre inverse : le nœud d'origine a été raccourci (`avant`), les nœuds
// ajoutés le suivent. Si Vue (ou autre) a réécrit le nœud entre-temps, on retire seulement nos ajouts.
const poses = [];
// Gestes faits depuis le chargement (nœuds posés, césures ajoutées à un mot doublé, îlots marqués) : une
// passe qui n'en fait aucun laisse la page telle quelle, la suivante trouverait les mêmes blocs.
let gestes = 0;

function defairePoses() {
  while (poses.length) {
    const { node, origine, avant, ajouts } = poses.pop();
    if (node.isConnected && node.data === avant && ajouts.every((a) => a.isConnected)) node.data = origine;
    for (const a of ajouts) a.remove();
  }
}

// Remplace [debut, fin) du nœud par les nœuds que `fabrique` construit pour ce texte.
function remplacer(node, debut, fin, fabrique) {
  const origine = node.data;
  const ajouts = [...fabrique(origine.slice(debut, fin))];
  if (fin < origine.length) ajouts.push(document.createTextNode(origine.slice(fin)));
  node.after(...ajouts);
  node.data = origine.slice(0, debut);
  poses.push({ node, origine, avant: node.data, ajouts });
  gestes++;
}

// Le texte dans un <span> qui porte `attribut`.
const dansUnSpan = (attribut) => (texte) => {
  const span = document.createElement('span');
  span.setAttribute(attribut, '');
  span.textContent = texte;
  return [span];
};
// Ponctuation de tête renvoyée seule en fin de ligne (« -- | dry-run », « (-- | fork-session ») : elle reste
// collée au caractère qui la suit, dans un <span> insécable (revue r2, m-a).
const colle = dansUnSpan('data-cesure-colle');
// Le mot à césurer, seul en `hyphens: auto`.
const enveloppe = dansUnSpan('data-cesure');

function decoupe(bornes) {
  return (texte) => {
    const out = [];
    let i = 0;
    for (const b of bornes) {
      out.push(document.createTextNode(texte.slice(i, b)), document.createElement('wbr'));
      i = b;
    }
    out.push(document.createTextNode(texte.slice(i)));
    return out;
  };
}

// Repli, pour un mot que ni le dictionnaire ni sa ponctuation ne permettent de couper (un nom : « postgresql »,
// « GEOSERVER ») : une césure conditionnelle (U+00AD) là où il se coupait, dans un double du mot. Le texte
// vu (aria-hidden, non sélectionnable) porte le trait ; une copie sans U+00AD, hors écran, donne le nom
// accessible et le texte copié (revue r1, m1). Une U+00AD dans son propre <span> ne marche pas : Chromium
// renvoie alors le trait seul à la ligne.
function double(position) {
  return (texte) => {
    const vu = document.createElement('span');
    vu.setAttribute('data-cesure-vu', '');
    vu.setAttribute('aria-hidden', 'true');
    vu.textContent = texte.slice(0, position) + SHY + texte.slice(position);
    const copie = document.createElement('span');
    copie.setAttribute('data-cesure-copie', '');
    copie.textContent = texte;
    return [vu, copie];
  };
}

// Le trait d'un U+00AD est-il dessiné (la ligne se coupe là) ? Sa boîte a alors une largeur.
const traitDessine = (range, node, i) => rectsDe(range, node, i).some((x) => x.width > 0.1);

// Dans un conteneur flex ou grid, chaque élément enfant est un élément de la grille : y poser un <span>
// couperait le texte en plusieurs colonnes (« K8s pour | déve-loppeurs | Java » dans un lien inline-flex).
// Le texte entier passe d'abord dans un <span>, qui tient la place de l'élément anonyme qu'il formait.
function horsDeLaGrille(node) {
  const d = getComputedStyle(node.parentElement).display;
  if (!/flex|grid/.test(d)) return node;
  const span = document.createElement('span');
  remplacer(node, 0, node.data.length, (texte) => {
    span.textContent = texte;
    return [span];
  });
  return span.firstChild;
}

// Mot d'un îlot Vue coupé de force (`mot` : un mot, pas une ponctuation) : il reçoit d'abord data-cesure, sans
// toucher aux nœuds. L92 (revue UX de L88 r4, m-d) : déjà marqué et encore coupé de force, le navigateur n'a pas
// de dictionnaire de césure pour cette langue (« Document|ation » dans le Chrome de la revue) : repli comme hors
// d'un îlot, le mot doublé avec sa césure conditionnelle. Seulement une fois l'îlot hydraté (Vue relit son DOM à
// l'hydratation), et hors d'un conteneur flex ou grid (le doublé y ferait de nouveaux éléments de la grille). Vue
// remplace le texte entier d'un élément dont la valeur change : nos nœuds partent avec l'ancien texte, le calcul
// suivant les repose. Renvoie vrai si le mot n'a pas de repli.
function ilotSansRepli(ilot, el, mot) {
  if (!mot) return true;
  if (el.hasAttribute('data-cesure')) return ilot.hasAttribute('ssr') || /flex|grid/.test(getComputedStyle(el).display);
  el.setAttribute('data-cesure', '');
  gestes++;
  return true;
}

// Mot déjà doublé, encore coupé de force en `coupure`. Un U+00AD voisin dont le trait n'est pas dessiné dit que la
// ligne ne tient pas ce trait (« jdbccon- » est plus large que « jdbcconf » : la ligne se coupe alors
// de force juste avant ou une lettre ou deux après lui) : on le retire et on cherche plus tôt que lui.
// Sinon, une césure de plus dans la suite de lettres coupée (revue r3, M3-ter).
// Le texte vu est un ajout du mot doublé : il part avec lui, rien à défaire ici.
function recesurerDouble(node, coupure, range) {
  let data = node.data;
  let k = coupure;
  let plafond = k;
  let g = k;
  while (g > 0 && LETTRE.test(data[g - 1])) g--;
  let f = k;
  while (f < data.length && LETTRE.test(data[f])) f++;
  const apres = data[f] === SHY && !traitDessine(range, node, f);
  const avant = g > 0 && k - g <= 2 && data[g - 1] === SHY && !traitDessine(range, node, g - 1);
  if (apres) {
    data = data.slice(0, f) + data.slice(f + 1);
    plafond = f - 1;
  }
  if (avant) {
    data = data.slice(0, g - 1) + data.slice(g);
    k -= 1;
    plafond = g - 2;
  }
  const p = positionDeRepli(data, k, plafond);
  if (p > 0) data = data.slice(0, p) + SHY + data.slice(p);
  if (data !== node.data) {
    node.data = data;
    gestes++;
  }
}

// Nombre ou ponctuation de tête coupés de force : posé ici (vrai), sinon le bloc est un mot ou un nom (faux).
function nombreOuSigne(node, { debut, texte, coupure }, interieur) {
  // Un nombre soudé à son voisin par une insécable (« 149 888 ») qui tient seul : il passe entier à la
  // ligne suivante plutôt que d'être coupé entre deux chiffres.
  if (NOMBRE.test(interieur) && INSECABLE.test(node.data[debut - 1] ?? '')) {
    remplacer(node, debut, debut, () => [document.createElement('wbr')]);
    return true;
  }
  // Un nombre et son unité (« 46,9 % ») plus larges que la ligne : rien à couper dans le nombre.
  if (NOMBRE_SEUL.test(interieur) && coupure >= debut + texte.indexOf(interieur) + interieur.length) return true;
  // Ponctuation de tête seule en fin de ligne : collée au caractère qui suit.
  if (coupure < debut + texte.length && !ALNUM.test(node.data.slice(debut, coupure))) {
    const suivant = String.fromCodePoint(node.data.codePointAt(coupure)).length;
    remplacer(node, debut, coupure + suivant, colle);
    return true;
  }
  return false;
}

// Mot ou nom coupé de force dans le nœud `node` (élément d'origine `el`) : découpé à ses bornes, enveloppé pour
// la césure du navigateur, ou doublé avec une césure de repli.
function cesurerMot({ node, el }, { debut, texte, coupure }, interieur, motPur) {
  let mot = interieur;
  let d = debut + texte.indexOf(interieur);
  const elision = ELISION.exec(mot);
  if (elision) {
    d += elision[1].length;
    mot = mot.slice(elision[1].length);
  }
  const bornes = motPur ? [] : bornesDeNom(texte);
  if (bornes.length) remplacer(node, debut, debut + texte.length, decoupe(bornes));
  else if (!el.hasAttribute('data-cesure') && /\p{L}{6,}/u.test(mot)) {
    // La ponctuation qui suit le mot reste dans son <span> : hors de lui, Chromium la renverrait seule à la
    // ligne (« com-|prendre|, utiliser », revue r2, m-a).
    remplacer(node, d, debut + texte.length, enveloppe);
  } else doublerAuRepli(node, coupure);
}

// Le mot (suite sans espace) coupé de force en `coupure`, doublé avec sa césure de repli s'il en a une.
function doublerAuRepli(node, coupure) {
  const p = positionDeRepli(node.data, coupure);
  if (p < 1) return;
  let g = p;
  while (g > 0 && !/\s/.test(node.data[g - 1])) g--;
  let f = p;
  while (f < node.data.length && !/\s/.test(node.data[f])) f++;
  remplacer(node, g, f, double(p - g));
}

// Une ponctuation seule (d'un côté ou de l'autre de la coupure) n'est pas un mot à césurer.
const ponctuationSeule = (node, { debut, texte, coupure }) =>
  !ALNUM.test(node.data.slice(debut, coupure)) || !ALNUM.test(node.data.slice(coupure, debut + texte.length));

function traiter({ node: origine, blocs }, range) {
  const el = origine.parentElement;
  const ilot = el.closest('astro-island');
  const dejaDouble = el.hasAttribute('data-cesure-vu');
  const node = ilot || dejaDouble ? origine : horsDeLaGrille(origine);
  // Du dernier bloc au premier : les positions des blocs précédents restent valables.
  for (const bloc of [...blocs].reverse()) {
    const interieur = sansBords(bloc.texte);
    if (!interieur) continue;
    const motPur = MOT.test(interieur) && !CAMEL.test(interieur);
    // Dans un îlot, aucun nœud n'est touché (sauf repli, voir ilotSansRepli).
    if (ilot && !dejaDouble && ilotSansRepli(ilot, el, motPur && !ponctuationSeule(node, bloc))) continue;
    if (dejaDouble) recesurerDouble(node, bloc.coupure, range);
    else if (!nombreOuSigne(node, bloc, interieur)) cesurerMot({ node, el }, bloc, interieur, motPur);
  }
}

// L121 : ligne coupée juste avant un tiret collé au mot (« solved|—now ») : ce n'est pas le mot qui déborde,
// c'est le tiret qui ouvre la ligne. Le dernier tiret ainsi coupé du nœud reste collé à la dernière lettre de
// son mot ; la ligne se coupe alors après lui (« solved—|now »), ou le mot passe entier à la ligne suivante.
// Les blocs d'avant restent à traiter ; ceux d'après, passés dans un nouveau nœud, attendent la passe suivante.
function collerTiret({ node: origine, blocs }) {
  const avantTiret = (b) => b.coupure > b.debut && TIRET.test(origine.data[b.coupure] ?? '') && ALNUM.test(origine.data[b.coupure - 1]);
  const tiret = blocs.findLast(avantTiret);
  if (!tiret || origine.parentElement.closest('astro-island, [data-cesure-vu]')) return { node: origine, blocs };
  const node = horsDeLaGrille(origine);
  remplacer(node, tiret.coupure - 1, tiret.coupure + 1, colle);
  return { node, blocs: blocs.filter((b) => b.debut < tiret.debut) };
}

export function marquerCesures(racine = document.body) {
  defairePoses();
  for (const el of racine.querySelectorAll('[data-cesure]')) el.removeAttribute('data-cesure');
  const range = document.createRange();
  // Un mot césuré change les lignes de son élément (et parfois la largeur d'une colonne voisine) ; un nom
  // découpé à sa ponctuation peut garder un morceau trop large, que le dictionnaire peut ne pas couper : on
  // recommence, borné. Une passe qui ne change rien arrête la boucle : ce qui reste coupé est hors de portée
  // du script (le texte d'un îlot Vue, déjà marqué ; un nom sans frontière de syllabe), les passes suivantes
  // le retrouveraient à l'identique (revue de code r4 : /ecosystem allait toujours au plafond).
  let passe = 0;
  while (passe < 8) {
    const signes = signesSeuls(racine, range);
    const coupes = blocsCoupes(racine, range, signes.blocs);
    if (!coupes.length && !signes.colles.length && !signes.bornes.length) break;
    const avant = gestes;
    for (const c of coupes) traiter(collerTiret(c), range);
    poserDansLeCode(signes);
    passe++;
    if (gestes === avant) break;
  }
  return passe;
}

export function installerCesure() {
  let observateur = null;
  let image = 0;
  let taille = '';
  const lancer = () => {
    cancelAnimationFrame(image);
    image = requestAnimationFrame(() => {
      // Nombre de passes du dernier calcul : un test sait ainsi que la boucle converge avant sa borne.
      document.documentElement.dataset.cesurePasses = String(marquerCesures(document.body));
      const r = document.body.getBoundingClientRect();
      taille = `${r.width}x${r.height}`;
      // Taille du <body> au dernier calcul : un test sait ainsi que la césure suit la mise en page.
      document.documentElement.dataset.cesureMesure = taille;
    });
  };
  const brancher = () => {
    observateur?.disconnect();
    // Après un échange du <body> (navigation interne), les nœuds posés sur l'ancienne page sont partis.
    poses.length = 0;
    taille = '';
    // Hors du rappel de l'observateur (image suivante) : marquer change la hauteur du <body>, ce qui
    // relancerait l'observateur dans le même cycle (« ResizeObserver loop »).
    observateur = new ResizeObserver(([e]) => {
      const r = e.target.getBoundingClientRect();
      if (`${r.width}x${r.height}` !== taille) lancer();
    });
    observateur.observe(document.body);
    if (document.fonts?.ready) document.fonts.ready.then(lancer);
  };
  document.addEventListener('astro:page-load', brancher);
  // L92 : un îlot hydraté peut recevoir le repli de césure, refusé avant (voir traiter) ; l'évènement ne
  // remonte pas, on l'écoute à la capture.
  document.addEventListener('astro:hydrate', lancer, true);
}
