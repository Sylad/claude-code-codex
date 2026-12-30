// L88 — règles de la césure sur le texte seul, sans DOM (src/lib/cesure.mjs les applique à la page) : bords
// d'un bloc, bornes naturelles d'un nom, frontières de syllabe, position de la césure de repli.
// Tests : tests/l88-cesure-regles.test.mjs (règles), tests/l88-cesure*.e2e.test.mjs (rendu).

const HORS_MOT = /[^\p{L}\p{M}\p{N}]/u;
// Le texte sans ses signes de bord (ni lettre, ni marque, ni chiffre) au début et à la fin.
export function sansBords(texte) {
  const c = [...texte];
  let a = 0;
  while (a < c.length && HORS_MOT.test(c[a])) a++;
  let z = c.length;
  while (z > a && HORS_MOT.test(c[z - 1])) z--;
  return c.slice(a, z).join('');
}
// Dernière suite sans espace du texte ({ index, texte }), ou null si le texte finit par une espace.
export function finDeTexte(texte) {
  let d = texte.length;
  while (d > 0 && !/\s/.test(texte[d - 1])) d--;
  return d < texte.length ? { index: d, texte: texte.slice(d) } : null;
}
// Un mot : lettres seulement (apostrophes et traits d'union compris).
export const MOT = /^[\p{L}\p{M}'’\-‐]+$/u;
export const CAMEL = /\p{Ll}\p{Lu}/u;
export const LETTRE = /[\p{L}\p{M}]/u;
// Une coupure dans une suite de signes (« »…). ») ne coupe aucun mot.
export const ALNUM = /[\p{L}\p{N}]/u;
// Coupure déjà permise sans trait de césure : après un trait d'union écrit, une barre oblique ou un tiret
// (L121 : « solved—|now »).
export const APRES_PERMIS = /[-‐‑/–—―]/u;
// Tiret demi-cadratin ou cadratin collé au mot qui le précède (« solved—now », « sécurité—restent ») :
// Chromium peut couper la ligne AVANT lui (UAX #14, classe B2), ce qui détache le mot de son tiret sans trait.
export const TIRET = /[–—―]/u;
export const SHY = '­';
// Espace où une ligne peut se couper (une insécable soude ses voisins : elle n'en est pas une).
export const ESPACE = /[ \t\n\r\f]/;

// Bornes naturelles d'un nom : indices i (0 < i < longueur) avant lesquels un <wbr> peut se poser —
// après un signe de ponctuation ou un symbole (/ _ . : = → …), sauf une apostrophe, un guillemet ou un signe
// ouvrant ; avant une parenthèse ou un crochet ouvrant ; entre minuscule et majuscule ; entre lettres et
// chiffres.
const SIGNE = /[\p{P}\p{S}]/u;
const PAS_APRES = /['’«“‘([{<\-‐]/u;
// Une borne ne laisse jamais un morceau sans lettre ni chiffre (« / » seul en fin de ligne, « ) » seul en
// début : revue r2, m-a) ; entre lettres et chiffres, au moins 3 caractères de chaque côté dans la suite
// de lettres et de chiffres (« warhammer|40k », jamais « warhammer40|k » : revue r2, M3-bis).
const MIN_CHIFFRES = 3;
const OUVRANT = /[([{<]/;
const lettresPuisChiffres = (a, b) => (/\p{L}/u.test(a) && /\p{N}/u.test(b)) || (/\p{N}/u.test(a) && /\p{L}/u.test(b));

// Entre lettres et chiffres (caractères c[k - 1] et c[k]) : au moins MIN_CHIFFRES de chaque côté dans la suite.
function borneLettresChiffres(c, k) {
  let g = k;
  while (g > 0 && ALNUM.test(c[g - 1])) g--;
  let d = k;
  while (d < c.length && ALNUM.test(c[d])) d++;
  return k - g >= MIN_CHIFFRES && d - k >= MIN_CHIFFRES;
}

// Un <wbr> peut-il se poser avant le caractère c[k] ? (Les morceaux de chaque côté ont une lettre ou un chiffre.)
function estBorne(c, k) {
  const a = c[k - 1];
  const b = c[k];
  if (SIGNE.test(a) && !PAS_APRES.test(a) && (ALNUM.test(b) || OUVRANT.test(b))) return true;
  if (OUVRANT.test(b) && ALNUM.test(a)) return true;
  if (/\p{Ll}/u.test(a) && /\p{Lu}/u.test(b)) return true;
  // Fin d'un sigle en capitales devant un mot capitalisé : « JDBC|Store », « MCP|Servers » (revue r4),
  // jamais « UR|Ls » (le mot qui s'ouvre a au moins 2 minuscules) ni « O|Auth » (un sigle a au moins
  // 2 capitales, L92).
  // Autour de la borne : 2 capitales (le sigle), la capitale qui ouvre le mot, 2 minuscules.
  if (/^\p{Lu}{3}\p{Ll}{2}/u.test(c.slice(Math.max(0, k - 2), k + 3).join(''))) return true;
  return lettresPuisChiffres(a, b) && borneLettresChiffres(c, k);
}

export function bornesDeNom(texte) {
  const c = [...texte];
  const out = [];
  let i = 0;
  for (let k = 1; k < c.length; k++) {
    i += c[k - 1].length;
    if (!c.slice(0, k).some((x) => ALNUM.test(x)) || !c.slice(k).some((x) => ALNUM.test(x))) continue;
    if (estBorne(c, k)) out.push(i);
  }
  return out;
}

// Frontière de syllabe dans un mot sans dictionnaire (un nom : « postgresql », « modelcontextprotocol »,
// « tokens ») : la coupure p sépare deux syllabes si
//   - voyelle | consonne suivie d'une voyelle ou d'un groupe insécable (« to|kens », « proto|col ») ;
//   - consonne | consonne, sauf au milieu d'un groupe insécable (« con|text », « context|protocol »,
//     « post|gresql », jamais « contextp|rotocol ») ;
// et s'il reste une voyelle de chaque côté. Jamais devant une voyelle (« tok|ens », « prot|ocol »).
// Un sigle sans voyelle (« jdbc », « html ») ne forme pas de syllabe : il se détache d'un bloc, devant la
// syllabe qui le suit (« jdbc|config », revue r3, M3-ter), jamais en son milieu (pas de voyelle à gauche).
// Le sigle ne prend pas au mot anglais qui le suit son « s » d'attaque : « jdbc|store », « html|span »,
// jamais « jdbcs|tore », « htmls|pan » (revues r4 et r5) : « s » suivi d'une occlusive (p, t, k, c, q) ouvre la
// syllabe, avec au plus un l ou un r (« stream »). Une règle de syllabation, plus une liste de mots (L92).
// « s » + l, m, n ou w ouvre aussi une syllabe après un sigle (« wms|slot », « jdbc|smart ») ; un sigle ne finit
// pas sur la moitié d'un « ss » dont l'autre ouvre la syllabe suivante : jamais « wmss|lot » (L132, revue r5).
const VOYELLE = /[aeiouyàâäéèêëîïôöùûüÿæœ]/iu;
const GROUPE = /^(?:[bcdfgkptv][lr]|[cpst]h|gn|qu)$/iu;
const S_ATTAQUE = /^s(?:[ptkcq][lr]?|[lmnw])[aeiouyàâäéèêëîïôöùûüÿæœ]/iu;
// Après un sigle sans voyelle (`gauche`) : vrai ou faux quand le « s » d'attaque tranche, null sinon.
function apresSigle(gauche, droite) {
  if (/s$/iu.test(gauche) && /^[ptkcq]/iu.test(droite)) return false;
  if (/ss$/iu.test(gauche) && S_ATTAQUE.test(`s${droite}`)) return false;
  if (S_ATTAQUE.test(droite)) return true;
  return null;
}

export function frontiereDeSyllabe(mot, p) {
  const a = mot[p - 1];
  const b = mot[p];
  const c = mot[p + 1] ?? '';
  if (!a || !b || !LETTRE.test(a) || !LETTRE.test(b)) return false;
  if (!VOYELLE.test(mot.slice(p))) return false;
  const gauche = mot.slice(0, p);
  const sigle = VOYELLE.test(gauche) ? null : apresSigle(gauche, mot.slice(p));
  if (sigle !== null) return sigle;
  if (VOYELLE.test(b)) return false;
  // Ce qui ouvre la syllabe de droite : une consonne puis une voyelle, ou un groupe insécable.
  const attaque = VOYELLE.test(c) || (GROUPE.test(b + c) && VOYELLE.test(mot[p + 2] ?? ''));
  if (!attaque) return false;
  return VOYELLE.test(a) || !GROUPE.test(a + b);
}

// Où poser la césure de repli : à la frontière de syllabe la plus proche de la coupure forcée, sans la
// dépasser ni dépasser `plafond`, avec au moins 3 lettres de chaque côté dans la suite de lettres coupée
// (revue r2, M3-bis : plus de « modelcontextp-rotocol » ni de « tok-ens »). -1 si aucune : le mot reste
// alors à la coupure du navigateur, que la mise en page doit éviter (une colonne assez large).
// Le trait peut être plus large que la lettre dont il prend la place (« - » contre « f ») : si la ligne ne
// le tient pas, Chromium coupe de nouveau de force, et la passe suivante cherche plus tôt (`plafond`).
// Une coupure qui laisse de la ponctuation seule (k au bout de la suite de lettres, insécables comprises)
// se cherche dans la suite qui la précède.
export function positionDeRepli(texte, k, plafond = k) {
  let d = k;
  while (d > 0 && !LETTRE.test(texte[d - 1]) && !ESPACE.test(texte[d - 1]) && texte[d - 1] !== SHY) d--;
  let g = d;
  while (g > 0 && LETTRE.test(texte[g - 1])) g--;
  while (d < texte.length && LETTRE.test(texte[d])) d++;
  if (d - g < 6) return -1;
  const mot = texte.slice(g, d);
  for (let p = Math.min(k, plafond, d - 3); p >= g + 3; p--) {
    if (frontiereDeSyllabe(mot, p - g)) return p;
  }
  return -1;
}

// Élision (« d'implémentation », « l'encyclopédie ») : seul le mot qui suit l'apostrophe est césuré, pour
// que ses 3 lettres minimales soient les siennes (« d'im-plémentation » en laissait 2).
export const ELISION = /^(\p{L}{1,5}['’])(?=\p{L})/u;

export const NOMBRE = /^[\p{N}.,]+$/u;
export const NOMBRE_SEUL = /^\p{N}+(?:[.,]\p{N}+)?$/u;
export const INSECABLE = /[   ]/;

