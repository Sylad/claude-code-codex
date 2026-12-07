// L18 — le site TUTOIE son lecteur, partout. Mesuré sur le site CONSTRUIT (`npx astro build` avant) :
// le texte visible de chaque page de dist/ ne s'adresse jamais au lecteur par « vous » (pronoms, possessifs,
// verbes conjugués en -ez / -iez). Relevé avant L18 : 16 « vous/votre/vos » et 4 verbes en -ez sur 6 pages
// (À propos, Nouveautés, une étude de cas…), contre ~460 marques du tutoiement ; après : 0.
//
// Hors contrôle, parce que ce n'est pas le site qui parle au lecteur :
//  - les éléments marqués `data-texte-tiers` : titres des articles des flux RSS de /learning, et toute citation
//    d'un texte écrit par un autre (libellé d'un relevé bancaire…). L102 : les résumés de /learning, écrits par le
//    batch du site, ne sont plus exemptés, et une citation entre « » non plus : un libellé d'interface du site
//    cité entre guillemets reste le site qui parle ; une vraie citation de tiers se marque `data-texte-tiers`.
//  - le code (<pre>, <code>), les scripts, les styles, et le texte en anglais (lang="en").
// Les libellés écrits dans la page par le navigateur (séparateur et annonce des Nouveautés) sont vérifiés
// dans les scripts servis (dist/_astro/*.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const VOUS = /(?<![\p{L}\d'’-])(vous|votre|vos|vôtres?)(?![\p{L}\d-])/giu;
// Verbe à la 2e personne du pluriel : minuscules, éventuellement une capitale en tête (« Utilisez »).
// L102 : aussi après une élision (« N'hésitez ») et devant un pronom lié par un trait d'union (« Allez-y »,
// « Notez-le ») ; le nom « rendez-vous » reste hors compte quand un déterminant le précède (voir plus bas).
const EZ = /(?<![\p{L}\d-])(\p{Lu}?\p{Ll}+i?ez)(?:-(\p{Ll}+))?(?![\p{L}\d])/gu;
// Pronoms qui suivent un impératif par un trait d'union ; tout autre mot lié n'est pas un verbe.
// L133 : « vous » aussi, pour l'inversion (« Pouvez-vous », « Savez-vous ») et l'impératif pronominal
// (« Asseyez-vous »).
const PRONOMS_LIES = new Set(['y', 'en', 'le', 'la', 'les', 'lui', 'leur', 'moi', 'nous', 'vous']);
// L133, 4e passe : « rendez-vous » n'est plus exempté d'office. « Rendez-vous sur la page. » est un impératif qui
// vouvoie ; seul le NOM reste hors compte, et il se reconnaît au déterminant (ou à l'adjectif, à la préposition) qui
// le précède : « un rendez-vous », « les rendez-vous », « prise de rendez-vous », « sur rendez-vous ». Sans lui —
// en tête de phrase (« Rendez-vous pris. ») comme ailleurs — la forme est comptée : écrire « Le rendez-vous est pris. ».
const AVANT_NOM_RENDEZ_VOUS = new Set(['un', 'le', 'les', 'des', 'du', 'de', 'ce', 'ces', 'cet', 'mon', 'ton', 'son', 'mes', 'tes', 'ses',
  'notre', 'nos', 'leur', 'leurs', 'au', 'aux', 'quel', 'quels', 'chaque', 'aucun', 'premier', 'prochain', 'dernier', 'nouveau',
  'nouveaux', 'autre', 'autres', 'seul', 'sur', 'sans', 'par', 'deux', 'trois']);
// L138 : le déterminant peut suivre une élision (« d'un rendez-vous », « qu'un rendez-vous ») : l'apostrophe le
// sépare du mot d'avant, comme une espace.
const MOT_AVANT = /(?<![\p{L}\d-])(\p{L}+)[ \u00a0]$/u;
const estNomRendezVous = (texte, m) => m[1].toLowerCase() === 'rendez' && m[2] === 'vous'
  && AVANT_NOM_RENDEZ_VOUS.has(MOT_AVANT.exec(texte.slice(Math.max(0, m.index - 12), m.index))?.[1].toLowerCase());
// L133 : les trois verbes dont la 2e personne du pluriel ne finit pas en -ez, en inversion (« Êtes-vous »).
const INVERSION_IRREGULIERE = /(?<![\p{L}\d-])(êtes|faites|dites)-vous(?![\p{L}\d])/giu;
// Mots en -ez qui ne sont pas des verbes conjugués.
const PAS_VERBES = new Set(['chez', 'assez', 'nez', 'rez', 'lez', 'sez']);

function* pages(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) yield* pages(p);
    else if (p.endsWith('.html')) yield p;
  }
}

/** Retire chaque élément dont la balise ouvrante vérifie `ouvrante`, avec tout son contenu (balises de même nom équilibrées). */
export function retirerElements(html, ouvrante) {
  let out = html;
  for (;;) {
    const m = ouvrante.exec(out);
    if (!m) return out;
    const nom = m[1].toLowerCase();
    const balise = new RegExp(`<(/?)${nom}\\b[^>]*>`, 'gi');
    balise.lastIndex = m.index + m[0].length;
    let profondeur = 1;
    let fin = out.length;
    let b = balise.exec(out);
    while (b) {
      profondeur += b[1] ? -1 : 1;
      if (profondeur === 0) { fin = b.index + b[0].length; break; }
      b = balise.exec(out);
    }
    out = out.slice(0, m.index) + ' ' + out.slice(fin);
  }
}

/** Remplace par `par` chaque segment qui va de `debut` au `fin` suivant (parcours linéaire, sans expression régulière). */
function remplacerEntre(texte, debut, fin, par) {
  let out = '';
  let i = 0;
  for (;;) {
    const a = texte.indexOf(debut, i);
    const b = a < 0 ? -1 : texte.indexOf(fin, a + 1);
    if (b < 0) return out + texte.slice(i);
    out += texte.slice(i, a) + par;
    i = b + 1;
  }
}

export function texteAdresse(html) {
  let h = html.replace(/<(script|style|pre|code|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  h = retirerElements(h, /<([a-z][\w-]*)\b[^>]*\sdata-texte-tiers\b[^>]*>/i);
  h = retirerElements(h, /<([a-z][\w-]*)\b[^>]*\slang="en"[^>]*>/i);
  const texte = remplacerEntre(h, '<', '>', ' ')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;|&#160;|&#x202f;/gi, ' ')
    .replace(/&amp;/g, '&');
  return texte.replace(/\s+/g, ' ');
}

export function vouvoiements(texte) {
  const ez = [...texte.matchAll(EZ)]
    .filter((m) => !PAS_VERBES.has(m[1].toLowerCase()) && (!m[2] || PRONOMS_LIES.has(m[2])) && !estNomRendezVous(texte, m))
    .map(([, verbe]) => verbe);
  const irreguliers = [...texte.matchAll(INVERSION_IRREGULIERE)].map(([, verbe]) => verbe);
  return [...(texte.match(VOUS) ?? []), ...ez, ...irreguliers];
}

test('L18 — le détecteur voit le vouvoiement et laisse passer citations, tiers et faux amis', () => {
  assert.deepEqual(vouvoiements(texteAdresse('<p>Si vous trouvez une typo, passez par GitHub.</p>')), ['vous', 'trouvez', 'passez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>Utilisez votre appareil.</p>')), ['votre', 'Utilisez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>La section <span data-texte-tiers>« vos autres comptes »</span> du relevé, chez moi, assez court.</p>')), []);
  assert.deepEqual(vouvoiements(texteAdresse('<ul data-texte-tiers><li><ul><li>x</li></ul>vos données</li></ul><p>Tu lis.</p>')), []);
  assert.deepEqual(vouvoiements(texteAdresse('<ul data-texte-tiers><li>x</li></ul><p>Vous lisez.</p>')), ['Vous', 'lisez']);
  assert.deepEqual(vouvoiements(texteAdresse('<code>chmod --vous</code><p lang="en">Vous</p>')), []);
});

test('L102 — le détecteur voit l\'élision, l\'impératif lié à un pronom et le libellé cité entre « »', () => {
  assert.deepEqual(vouvoiements(texteAdresse("<p>N'hésitez pas, Allez-y, Notez-le, Proposez-la, Envoyez-le-moi.</p>")),
    ['hésitez', 'Allez', 'Notez', 'Proposez', 'Envoyez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>N&#39;hésitez pas.</p>')), ['hésitez']);
  // Un libellé d'interface du site cité entre guillemets reste le site qui parle.
  assert.deepEqual(vouvoiements(texteAdresse('<p>Clique sur « Envoyez votre avis ».</p>')), ['votre', 'Envoyez']);
  // Faux amis : le nom « rendez-vous » après son déterminant, « chez-soi », « rez-de-chaussée ».
  assert.deepEqual(vouvoiements(texteAdresse('<p>Un rendez-vous chez-soi au rez-de-chaussée.</p>')), []);
});

test('L133 — le détecteur voit l\'inversion du sujet « vous » lié par un trait d\'union', () => {
  assert.deepEqual(vouvoiements(texteAdresse('<p>Pouvez-vous relire ? Savez-vous pourquoi ? Pourriez-vous essayer ?</p>')),
    ['Pouvez', 'Savez', 'Pourriez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>Asseyez-vous. Allez-vous-en.</p>')), ['Asseyez', 'Allez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>Êtes-vous prêt ? Que faites-vous ? Dites-vous bien ceci.</p>')),
    ['Êtes', 'faites', 'Dites']);
});

test('L133 — « rendez-vous » : le nom passe après son déterminant, l\'impératif est compté', () => {
  // L'impératif vouvoie, en tête de phrase comme au milieu.
  assert.deepEqual(vouvoiements(texteAdresse('<p>Rendez-vous sur la page.</p>')), ['Rendez']);
  assert.deepEqual(vouvoiements(texteAdresse('<p>Puis rendez-vous sur la page, et rendez-vous compte.</p>')), ['rendez', 'rendez']);
  // Sans déterminant, rien ne distingue le nom de l'impératif : compté (l'ancienne exemption passait « Rendez-vous pris »).
  assert.deepEqual(vouvoiements(texteAdresse('<p>Rendez-vous pris.</p>')), ['Rendez']);
  // Le nom, précédé de son déterminant, d'un adjectif ou d'une préposition.
  assert.deepEqual(vouvoiements(texteAdresse('<p>Le rendez-vous est pris, un rendez-vous, les rendez-vous, le prochain rendez-vous, une prise de rendez-vous, sur rendez-vous, Un rendez-vous.</p>')), []);
  assert.deepEqual(vouvoiements(texteAdresse('<p>Les&nbsp;rendez-vous, puis rendez-vous là-bas.</p>')), ['rendez']);
  // L138 : après une élision, le déterminant se lit toujours (« d'un rendez-vous » n'est pas un impératif).
  assert.deepEqual(vouvoiements(texteAdresse("<p>La prise d'un rendez-vous, l’autre rendez-vous, qu'un rendez-vous, d&#39;un rendez-vous.</p>")), []);
  assert.deepEqual(vouvoiements(texteAdresse("<p>Lis d'abord, puis rendez-vous là-bas ; aujourd'hui rendez-vous.</p>")), ['rendez', 'rendez']);
  // Le déterminant ne couvre que « rendez-vous » : un autre verbe lié à « vous » reste compté.
  assert.deepEqual(vouvoiements(texteAdresse('<p>Un asseyez-vous, le rendez-le.</p>')), ['asseyez', 'rendez']);
});

test('L102 — /learning : seuls les titres des articles sont des textes de tiers, les résumés du batch sont contrôlés', () => {
  const html = readFileSync(join(DIST, 'learning', 'index.html'), 'utf8');
  const tiers = [...html.matchAll(/<([a-z][\w-]*)\b[^>]*\sdata-texte-tiers\b[^>]*>/gi)].map((m) => m[1].toLowerCase());
  assert.ok(tiers.length >= 5, `seulement ${tiers.length} titres marqués`);
  assert.deepEqual([...new Set(tiers)], ['h3'], 'data-texte-tiers posé ailleurs que sur un titre d\'article');
  // Chaque résumé affiché reste dans le texte contrôlé.
  const RESUME = /<p class="text-sm text-ink-muted leading-relaxed \[overflow-wrap:anywhere\]"/g;
  const resumes = (html.match(RESUME) ?? []).length;
  assert.ok(resumes >= 5, `seulement ${resumes} résumés trouvés`);
  const controle = retirerElements(html, /<([a-z][\w-]*)\b[^>]*\sdata-texte-tiers\b[^>]*>/i);
  assert.equal((controle.match(RESUME) ?? []).length, resumes, 'un résumé est retiré du contrôle avec les titres');
});

test('L18 — aucune page du site construit ne vouvoie le lecteur', () => {
  const fautes = [];
  let n = 0;
  for (const f of pages(DIST)) {
    n++;
    const trouves = vouvoiements(texteAdresse(readFileSync(f, 'utf8')));
    if (trouves.length) fautes.push(`${relative(DIST, f)} : ${trouves.join(', ')}`);
  }
  assert.ok(n >= 30, `seulement ${n} pages dans dist (build à jour ?)`);
  assert.deepEqual(fautes, [], `vouvoiement adressé au lecteur :\n${fautes.join('\n')}`);
});

test('L18 — les pages principales tutoient bien (Démarrer, À propos, Nouveautés)', () => {
  for (const p of ['start/index.html', 'about/index.html', 'nouveautes/index.html']) {
    const t = texteAdresse(readFileSync(join(DIST, p), 'utf8'));
    assert.match(t, /(?<![\p{L}'’])(tu|te|toi|ton|ta|tes)(?!\p{L})/iu, `${p} : aucun tutoiement`);
  }
});

test('L18 — les libellés écrits par le navigateur (séparateur, annonce des Nouveautés) tutoient', () => {
  const dir = join(DIST, '_astro');
  const js = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const fautes = js.flatMap((f) => {
    const src = readFileSync(join(dir, f), 'utf8');
    return /visite/.test(src) ? (src.match(/[^"'`]{0,40}\b(votre|vos|vous)\b[^"'`]{0,40}/g) ?? []).map((m) => `${f} : ${m}`) : [];
  });
  assert.deepEqual(fautes, []);
});
