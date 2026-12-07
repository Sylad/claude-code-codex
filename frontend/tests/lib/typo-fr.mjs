// L133 — détecteur de typographie française, partagé par les gardes des fiches Tools tested (source des données) et
// des études de cas (texte rendu de dist/case-studies/). Deux niveaux :
//   - `ecartsInsecables` : tout (insécables de la ponctuation haute, des guillemets, des unités et des milliers, ET
//     format des nombres) — pour les fiches, dont la source porte elle-même ses insécables ;
//   - `ecartsFormatAnglais` : le seul format des nombres (« 6.1k★ », « 0.65 », « 6,000 », « $10 », « stars »…).
// L138 : les études de cas passent elles aussi `ecartsInsecables` (l138-etudes-insecables.e2e.test.mjs) ; trous et
// faux positifs des revues r4 de L133 un à un dans l138-typo-fr.test.mjs.
import { splitCode } from '../../src/lib/inline-code.mjs';

const UNITES = 'k|Ko|Mo|Go|To|KB|MB|GB|TB|M|%|s|ms|min|h|px|\\$|€|★';
const UNITE = `(?:${UNITES})(?![\\p{L}\\d])`;
// Unité collée au nombre (« 95% », « 4.7s », « 5h/hebdo », « 10k$ ») ; « k » et « M » collés ont leur propre règle.
// Un chiffre dans un nom (k3s, K8s, e2e) n'est pas un nombre.
const UNITES_COLLEES = 'Ko|Mo|Go|To|KB|MB|GB|TB|%|ms|min|s|h|px|\\$|€|★';
const UNITE_COLLEE = new RegExp(`(?<![\\p{L}\\d])\\d[\\d.,]*[kKM]?(?:${UNITES_COLLEES})(?![\\p{L}\\d])`, 'gu');

// Un point entre deux chiffres est un point décimal à l'anglaise (« 0.65 », « 1.8 GB », « 0.22s », « 97.9% »), quel
// que soit ce qui suit — une virgule, un point final (« 0.65. »), une plage (« 0.65-0.75 ») — sauf dans un numéro de
// version : collé à une lettre (v0.8.0, llama3.1), lié à un nom par un trait (FSL-1.1, claude-3.5), à plusieurs
// points (3.6.30, 3.6.x), suivi d'un trait et d'une lettre (3.7-alpha), ou après un nom de produit, de norme ou de
// licence qui se versionne (« Vue 3.5 », « Python ≥ 3.11 », « versions 1.8 »). Un nom absent de la liste s'y ajoute, ou la version s'écrit « v3.5 ».
const VERSIONNES = [
  'Apache', 'CC BY(?:-[A-Z]+)*', 'Elastic', 'Opus', 'Sonnet', 'Haiku', 'Fable', 'Claude', 'Gemini', 'GPT', '[Ll]lama', 'Qwen',
  'React', 'Vue', 'Astro', 'Vite', 'Nuxt', 'Angular', 'Svelte', 'Tailwind', 'TypeScript', 'NestJS', 'Next\\.js',
  'Node', 'Node\\.js', 'Python', 'Rust', 'Go', 'Zig', 'Java', 'PHP', 'Ruby', 'axe-core', 'Playwright', 'Chromium',
  'Kubernetes', 'Docker', 'PostgreSQL', 'Ubuntu', 'Debian', 'Alpine', 'WCAG', 'HTTP', 'TLS', 'OAuth', 'SDK',
  'GeoServer', 'GeoTools', 'GWC', 'Router', 'Query', 'Recharts', 'Leaflet', '[Cc]adence', '[Vv]ersions?', '[Ss]print',
  'Diffusion XL', // L139 : « Stable Diffusion XL 1.0 », le modèle cité par la légende des images d'avatar-pandora
];
const POINT_DECIMAL = new RegExp(
  `(?<![\\p{L}\\d.:])(?<!\\p{L}-)(?<!\\p{L}\\/)(?<!(?<![\\p{L}\\d])(?:${VERSIONNES.join('|')})[ \\u00a0](?:≥[ \\u00a0]?)?)\\d+\\.\\d+(?!\\d|\\.[\\dx]|-\\p{L})`, 'gu');

// Milliers : groupés par U+00A0 (« 7 939 », « 31 363 »). Sans séparateur, avec une autre espace, deux espaces ou une
// virgule (« 6,000 »), c'est un écart. Restent libres : un port ou un code (« port 8181 », « ports 3456/3458 »,
// « ports 80 et 3002 », « TCP 5701 », « erreur 1033 », « EPSG 4326 »), une référence de matériel (« RTX 5090 »,
// « 9900X »), un identifiant (#1234, /1234, x:1234), une largeur d'écran ou une taille d'image en pixels (« 1440 px »,
// « 1440 et 390 px », « 3740×2300 px » : la convention du site) et une ANNÉE — mais une année se reconnaît à son
// contexte, pas à sa seule valeur : « 2026 lignes » est une quantité. Un numéro de norme non plus (« ISO 8601 »,
// « RFC 9110 », « ISO/IEC 27001 », « EN 301549 », « NF 1234 ») : un sigle en capitales, seul, le précède (L138/t1).
// Une liste de ports suit son mot (« ports 8080, 8443 et 9000 », « ports 3456/3458 », « port 80 ou 3002 »).
const NORMES = '(?<![\\p{L}\\d])(?:ISO|IEC|RFC|EN|NF|IEEE|ECMA|DIN|BS|UIT-T|ITU-T)';
const CODES = `ports?|RTX|TCP|UDP|EPSG|error|erreur|code|${NORMES}`;
const ESP = '[ \\u00a0]';
const SECOND_PORT = `ports?${ESP}(?:\\d+(?:,${ESP}?|${ESP}?\\/${ESP}?|${ESP}(?:et|ou)${ESP}))+`;
const PIXELS = `${ESP}px|${ESP}et${ESP}\\d+${ESP}px`;
const MILLIERS_COLLES = new RegExp(`(?<![\\d,.\\p{L}#/:×])(?<!(?:${CODES})${ESP})(?<!${SECOND_PORT})\\d{4,}(?![\\d\\p{L}×]|${PIXELS})`, 'gu');
const MOIS = 'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre';
const AVANT_ANNEE = new RegExp(
  `(?:(?<![\\p{L}\\d])(?:${MOIS}|en|fin|début|depuis|courant|avant|après|année|printemps|été|automne|hiver|©)[ \\u00a0]|\\bmi-|(?:19|20)\\d\\d[-–/]|\\p{L}-)$`, 'iu');
// Après : une date ISO (2026-09-18), une plage d'années, ou la fin d'un titre (« Token optimizers 2026 »).
const APRES_ANNEE = /^(?:-\d\d(?!\d)|[-–/](?:19|20)\d\d(?!\d)|\n|$)/u;
// Un nom compté suit son nombre (« 2026 lignes ») ; après une année vient un mot-outil, un signe ou rien.
const MOTS_OUTILS = new Set(['et', 'ou', 'qui', 'que', 'où', 'à', 'a', 'au', 'aux', 'de', 'du', 'des', 'le', 'la', 'les', 'un', 'une', 'pour',
  'par', 'sur', 'sous', 'dans', 'avec', 'sans', 'vers', 'est', 'sont', 'ne', 'se', 'en', 'puis', 'mais', 'donc', 'car', 'ni', 'comme', 'quand', 'si']);
const MOT_SUIVANT = /^[ \u00a0](\p{Ll}[\p{L}\d]*)/u;
const suiviDUnNomCompte = (apres) => { const m = MOT_SUIVANT.exec(apres); return m !== null && !MOTS_OUTILS.has(m[1]); };
/** Vrai si le nombre de quatre chiffres placé en `index` est une année, d'après ce qui l'entoure. */
function estAnnee(texte, index, nombre) {
  if (!/^(?:19|20)\d\d$/.test(nombre)) return false;
  const apres = texte.slice(index + 4);
  return APRES_ANNEE.test(apres) || AVANT_ANNEE.test(texte.slice(Math.max(0, index - 12), index)) || !suiviDUnNomCompte(apres);
}

// URL en clair : masquée comme le code, sans la ponctuation qui la termine (« Voir https://…/docs! » : le « ! »
// reste de la prose). Mais dans une URL avec requête (« https://x.test/api?x=ok! »), un « ! » collé est une valeur
// de paramètre : il fait partie de l'adresse (L138/t2). Jamais d'insécable dedans : le lien ne marcherait plus.
const URL_EN_CLAIR = /https?:\/\/[^\s`?]*\?[^\s`]*[^\s`.,;:?)»]|https?:\/\/[^\s`]*[^\s`.,;:!?)»]/gu;
// Une insécable qui suit une URL n'est permise que devant un signe qui ferme la phrase (« … https://x.test : oui ») ;
// devant autre chose (« https://x.test :8443/path », « …/a /b », « …/a  /b » : deux insécables) elle est DANS
// l'adresse. Le signe peut être suivi de tout ce qui ne continue pas une adresse (« …/a !» », « …/a !" »).
const INSECABLE_DANS_URL = /https?:\/\/[^\s`]*[\u00a0\u202f](?![:;?!»](?![\p{L}\d\/#?=&%_~-])|[ \t\r\n]|$)/gu;
// Adresse ou chemin sans schéma (« kodza.dev/api /mcp ») : une insécable entre un segment et la barre qui le suit.
const INSECABLE_DANS_CHEMIN = /[\p{L}\d_.-][\u00a0\u202f]\/(?=[\p{L}\d_.-])|(?<=[\p{L}\d_.-])\/[\u00a0\u202f](?=[\p{L}\d_.-])/gu;

// Date et heure ISO 8601 (« 2026-12-04T10:30:00.000Z », « 2026-12-04T10:30+01:00 ») : une donnée, pas de la prose ;
// masquée comme une URL (ni « : » à espacer, ni « 00.000 » à lire comme un point décimal).
const ISO_8601 = /(?<![\p{L}\d])\d{4}-\d\d-\d\dT\d\d:\d\d[\d:.,]*(?:Z|[+-]\d\d:?\d\d)?/gu;

// Insécables remplacées le temps du découpage par des signes qui ne sont ni des espaces ni des lettres : une
// insécable au bord d'un extrait (« `npx vibe-kanban⍽` ») empêche `splitCode` de le reconnaître — et le rendu perd
// son <code> —, on la retrouve ainsi dans l'extrait.
const TEMOINS = { '\u00a0': '\ue000', '\u202f': '\ue001' };
const VERS_TEMOINS = (s) => s.replace(/[\u00a0\u202f]/g, (c) => TEMOINS[c]);
const SANS_TEMOINS = (s) => s.replace(/\ue000/g, '\u00a0').replace(/\ue001/g, '\u202f');

const cite = (src, index, long) =>
  src.slice(Math.max(0, index - 15), index + long + 10).replace(/\u00a0/g, '⍽').replace(/\u202f/g, '·');

// Après « 2,125 », une mesure dit que c'est une décimale française (« 2,125 secondes », « 1,250 Go ») ; un seul
// groupe, sinon c'est un millier à l'anglaise (« 6,000 lignes », « 1,234,567 octets »).
const MESURE_APRES = new RegExp(`^[ \\u00a0](?:${UNITES}|secondes?|minutes?|heures?|jours?|semaines?|mois|ans?|octets?|mètres?|km|kg|points?)(?![\\p{L}\\d])`, 'u');

// [motif, libellé, format anglais ?, filtre facultatif (texte, correspondance) → écart retenu]
const REGLES = [
  [/\S(?!\u00a0:)\s+:/gu, 'espace autre que U+00A0 devant « : »', false],
  [/\S(?!\u202f[;?!])\s+[;?!]/gu, 'espace autre que U+202F devant « ; ? ! »', false],
  [/\S[:;?!](?=\s|$)/gu, 'aucune espace devant le signe', false],
  [/[\p{L})»"’][:;?!](?=[\p{L}«»()"’,.])|[\p{L})»"’][;?!](?=\d)/gu, 'signe collé au mot qui le suit', false],
  [/«(?!\u00a0\S)/gu, 'pas de U+00A0 seule après « « »', false],
  [/(?<!\S\u00a0)»/gu, 'pas de U+00A0 seule avant « » »', false],
  // Un chiffre dans un nom (« WSL2 s'est ») n'est pas un nombre ; un retour à la ligne (fin de bloc) ne lie rien.
  [new RegExp(`(?<!\\p{L}[\\d.,]*)\\d(?!\\u00a0${UNITE})[^\\S\\n]+${UNITE}`, 'gu'), 'nombre séparé de son unité par autre chose qu\'une seule U+00A0', false],
  [UNITE_COLLEE, 'unité collée au nombre (U+00A0 attendue)', true],
  [/(?<![\p{L}\d])\d{1,2}h\d{2}(?![\p{L}\d])/gu, 'heure collée (« 20 h 42 » attendu, comme format-date)', true],
  [/(?<![\d,.\/])\d{1,3}(?!\u00a0\d{3}(?!\d))[^\S\n]+\d{3}(?!\d)/gu, 'milliers séparés par autre chose qu\'une seule U+00A0', false],
  [/(?<![\d,.\p{L}])[1-9]\d{0,2}(?:,\d{3})+(?!\d|,\d)/gu, 'milliers séparés par une virgule (format anglais)', true,
    (texte, m) => m[0].length > 5 || !MESURE_APRES.test(texte.slice(m.index + m[0].length))],
  [MILLIERS_COLLES, 'milliers non groupés (U+00A0 attendue)', true, (texte, m) => !estAnnee(texte, m.index, m[0])],
  [/(?<![\p{L}\d.,])(?<!Warhammer[ \u00a0])\d[\d.,]*[kKM](?![\p{L}\d])/gu, 'nombre collé à « k » ou « M » (format anglais)', true],
  [POINT_DECIMAL, 'point décimal à l\'anglaise (virgule attendue)', true],
  // Sans zéro en tête (« risk .65 »), ou multiplicateur collé (« x2.5 » ; « ×2.5 » est déjà lu ci-dessus).
  [/(?<![\p{L}\d.,)\]\/])\.\d+(?!\d|\p{L}|\.\d)/gu, 'point décimal à l\'anglaise (virgule attendue)', true],
  [/(?<![\p{L}\d])x\d+\.\d+(?!\d|\.\d)/gu, 'point décimal à l\'anglaise (virgule attendue)', true],
  [/[$€£]\s*\d/gu, 'symbole monétaire devant le nombre (« 0,10 $ » attendu)', true],
  [/(?<![\p{L}\d\/_.-])stars?(?![\p{L}\d\/_-])/giu, '« stars » au lieu de « étoiles »', true],
];

/** Insécables là où elles cassent une commande ou une adresse : dans un extrait de code, une URL, un chemin. */
function insecablesMalPlacees(parts, prose) {
  const dansLeCode = parts.filter((part, k) => k % 2 && /[\u00a0\u202f]/u.test(part))
    .map((part) => `insécable dans du code entre accents graves : « ${cite(part, 0, part.length)} »`);
  const dansUneUrl = [...prose.matchAll(INSECABLE_DANS_URL)].map((m) => `insécable dans une URL : « ${cite(prose, m.index, m[0].length)} »`);
  const sansUrl = prose.replace(URL_EN_CLAIR, 'URL');
  const dansUnChemin = [...sansUrl.matchAll(INSECABLE_DANS_CHEMIN)]
    .map((m) => `insécable dans une adresse ou un chemin : « ${cite(sansUrl, m.index, m[0].length)} »`);
  return [...dansLeCode, ...dansUneUrl, ...dansUnChemin];
}

function ecarts(texte, formatSeul) {
  const parts = splitCode(VERS_TEMOINS(String(texte))).map(SANS_TEMOINS);
  const avecUrl = parts.filter((_, k) => k % 2 === 0).join('`…`');
  // L'URL devient un mot : la ponctuation collée à l'adresse se lit comme collée à un mot.
  const prose = avecUrl.replace(URL_EN_CLAIR, 'URL').replace(ISO_8601, 'DATE');
  const regles = REGLES.filter(([, , format]) => format || !formatSeul);
  const deRegle = regles.flatMap(([re, quoi, , filtre]) => [...prose.matchAll(re)]
    .filter((m) => !filtre || filtre(prose, m))
    .map((m) => `${quoi} : « ${cite(prose, m.index, m[0].length)} »`));
  return formatSeul ? deRegle : [...insecablesMalPlacees(parts, avecUrl), ...deRegle];
}

/**
 * Écarts typographiques d'un texte de fiche ; chaque écart est cité avec son contexte. Le code entre `…` (découpé
 * comme au rendu, `splitCode`) et les URL en clair ne sont pas de la prose : on n'y exige rien, mais une insécable
 * y est un écart (une commande ou une adresse copiée ne marcherait plus).
 */
export const ecartsInsecables = (texte) => ecarts(texte, false);

/** Les seuls écarts de format des nombres (à l'anglaise), sans rien exiger des insécables. */
export const ecartsFormatAnglais = (texte) => ecarts(texte, true);

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decoder = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (tout, nom) => ENTITES[nom.toLowerCase()] ?? tout);

const BLOCS = new Set(['p', 'div', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'td', 'th', 'table', 'section', 'article',
  'header', 'footer', 'nav', 'figure', 'figcaption', 'blockquote', 'details', 'summary', 'dt', 'dd', 'dl', 'br', 'hr', 'img']);

/** Indice du « > » qui ferme la balise ouverte en `debut` : une valeur d'attribut entre guillemets peut contenir « > ». */
function finDeBalise(html, debut) {
  let guillemet = '';
  for (let j = debut + 1; j < html.length; j++) {
    const c = html[j];
    if (guillemet) guillemet = c === guillemet ? '' : guillemet;
    else if (c === '"' || c === "'") guillemet = c;
    else if (c === '>') return j;
  }
  return -1;
}

/**
 * Retire les balises (parcours linéaire) : une balise de bloc vaut un retour à la ligne, une balise en ligne rien.
 * Les attributs partent avec leur balise, même quand leur valeur contient « > » (alt="a > b", L138).
 */
function sansBalises(html) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = html.indexOf('<', i);
    const b = a < 0 ? -1 : finDeBalise(html, a);
    if (b < 0) return out + html.slice(i);
    const nom = /^\/?([a-z][a-z0-9]*)/i.exec(html.slice(a + 1, b))?.[1].toLowerCase();
    out += html.slice(i, a) + (BLOCS.has(nom) ? '\n' : '');
    i = b + 1;
  }
}

/** Remplace par `par` chaque segment qui va de `debut` au `fin` suivant (parcours linéaire). */
function sansSegments(texte, debut, fin, par = ' ') {
  let out = '';
  let i = 0;
  for (;;) {
    const a = texte.indexOf(debut, i);
    const b = a < 0 ? -1 : texte.indexOf(fin, a + debut.length);
    if (b < 0) return out + texte.slice(i);
    out += texte.slice(i, a) + par;
    i = b + fin.length;
  }
}

/**
 * Prose d'une page construite : son <title>, sa description, puis le texte de <main> sans code, schéma, script,
 * style ni citation marquée `<span data-texte-tiers>`. Une balise de bloc vaut un retour à la ligne, une balise en
 * ligne ne coupe rien (« 6,1 <b>k</b> »).
 */
export function prosePage(html) {
  const titre = sansBalises(html.slice(Math.max(0, html.indexOf('<title')), Math.max(0, html.indexOf('</title>'))));
  const description = /<meta\s+name="description"\s+content="([^"]*)"/i.exec(html)?.[1] ?? '';
  const debut = html.indexOf('<main');
  let main = debut < 0 ? '' : html.slice(debut, html.lastIndexOf('</main>'));
  for (const nom of ['script', 'style', 'pre', 'code', 'kbd', 'samp', 'svg', 'template']) {
    // « <pre » ne doit pas avaler « <progress » : le nom est suivi d'une espace (tabulation comprise, L138/t2) ou de « > ». Un extrait en ligne
    // (<code>, <kbd>, <samp>) devient « `…` », du code pour `ecarts` : la prose qui le suit s'y lie comme à un mot
    // (« avec <code>x</code> : » n'est pas « avec  : », L138).
    const par = ['code', 'kbd', 'samp'].includes(nom) ? '`…`' : ' ';
    for (const suite of ['>', ' ', '\t', '\n', '\r']) main = sansSegments(main, `<${nom}${suite}`, `</${nom}>`, par);
  }
  main = sansSegments(main, '<!--', '-->');
  // Citation littérale d'un texte écrit par un autre (un libellé, une promesse en anglais) : marquée, hors contrôle.
  // Elle devient « `…` », comme un extrait de code : la prose qui l'entoure s'y lie (« «⍽`…`⍽» »).
  main = main.replace(/<span\b[^>]*\sdata-texte-tiers\b[^>]*>[^<]*<\/span>/gi, '`…`');
  // Une phrase en anglais, marquée comme telle (`<span lang="en">`, `<q lang="en">`), suit la typographie anglaise.
  main = main.replace(/<(span|q)\b[^>]*\slang="en"[^>]*>[^<]*<\/\1>/gi, '`…`');
  const texte = sansBalises(main.replace(/[ \t\r\n\f\v]+/g, ' '));
  return [titre, description, texte].map(decoder).join('\n')
    .replace(/[ \t\r\f\v]+/g, ' ').replace(/ ?\n[ \n]*/g, '\n');
}
