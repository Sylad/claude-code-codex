// L138 (suite de L133, revues r4 du 04-12) — les études de cas portent TOUTES leurs insécables. Mesuré sur le site
// CONSTRUIT (`npx astro build` avant) : la prose rendue de /case-studies/ et de chacune de ses pages (titre,
// description, <main> sans code, schéma, citation de tiers ni phrase marquée lang="en") passe `ecartsInsecables` de
// tests/lib/typo-fr.mjs, le même détecteur que les fiches Tools tested : U+00A0 après « et avant », entre un nombre
// et son unité (« 1,3 MB », « 30 min », « 44 px ») et entre les milliers (« 1 500 », « 85 722 ») ; la ponctuation
// haute est liée par le middleware (L92). Relevé avant : 445 écarts sur 26 pages (116 « « », 116 « » », 121 unités,
// 29 milliers, et des faux positifs du détecteur) ; après : 0.
// Causes trouvées en route : `html` de l'étude cadence (src/contenus/etude-cadence/commun.ts) resserrait aussi les
// U+00A0 ; `toLocaleString("fr-FR")` groupe les milliers par U+202F (RtkStats) ; Astro remplace par une espace la
// U+00A0 écrite au bord d'une balise (« «⍽<em> ») — là, la source écrit `&nbsp;`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { ecartsInsecables, prosePage } from './lib/typo-fr.mjs';

const NBSP = ' ';
const FINE = ' ';
const RACINE = join(DIST, 'case-studies');
// HTML d'une page, insécables écrites comme caractères (Astro en sert certaines en `&nbsp;`).
const lire = (page) => readFileSync(join(RACINE, page, 'index.html'), 'utf8').replaceAll('&nbsp;', NBSP);
const PAGES = ['', ...readdirSync(RACINE).filter((d) => existsSync(join(RACINE, d, 'index.html'))).sort()];
const ecartsPage = (html) => ecartsInsecables(prosePage(html));

test('L138 — aucune étude de cas ne manque une insécable (guillemets, unités, milliers, ponctuation haute)', () => {
  assert.ok(PAGES.length >= 26, `seulement ${PAGES.length} pages sous /case-studies/`);
  const fautes = PAGES.flatMap((page) => ecartsPage(lire(page)).map((e) => `/case-studies/${page} — ${e.replace(/\n/g, '⏎')}`));
  assert.deepEqual(fautes, [], `${fautes.length} écart(s) :\n${fautes.join('\n')}`);
});

test('L138 — les formes relevées sont liées dans les pages construites', () => {
  for (const [page, tenus] of [
    ['token-savior', [`(1,3${NBSP}MB sur maritime)`]],
    ['cadence', [`«${NBSP}réussies${NBSP}»`, `25${NBSP}min et 266${NBSP}k jetons`, `«${NBSP}Le problème de la V1${NBSP}»`]],
    ['evatosorus', [`1${NBSP}500 espèces`]],
    ['hermes-agent', [`85${NBSP}722 skills`]],
    ['maritime-atlas', [`Capture «${NBSP}Navires AIS live${NBSP}» en cours de chargement`]],
    ['aetherwx-encyclopedia', [`«${NBSP}<em>j'ai généré`]],
    ['', [`149${NBSP}888`, `«${NBSP}sans verdict${NBSP}»`]],
  ]) {
    const html = lire(page);
    for (const tenu of tenus) assert.ok(html.includes(tenu), `/case-studies/${page} : « ${tenu} » absent`);
  }
});

test('L138 — chaque forme fautive remise dans une page construite rougit la garde', () => {
  // Une insécable rendue sécable, à sa place réelle.
  for (const [page, tenu, fautif, motif] of [
    ['token-savior', `1,3${NBSP}MB`, '1,3 MB', 'nombre séparé de son unité'],
    ['token-savior', `1,3${NBSP}MB`, '1,3MB', 'unité collée'],
    ['cadence', `«${NBSP}réussies`, '« réussies', 'pas de U+00A0 seule après'],
    ['cadence', `réussies${NBSP}»`, 'réussies »', 'pas de U+00A0 seule avant'],
    ['evatosorus', `1${NBSP}500 espèces`, '1 500 espèces', 'milliers séparés par autre chose'],
    ['evatosorus', `1${NBSP}500 espèces`, `1${FINE}500 espèces`, 'milliers séparés par autre chose'],
    ['maritime-atlas', `Capture «${NBSP}Navires`, 'Capture « Navires', 'pas de U+00A0 seule après'],
  ]) {
    const html = lire(page);
    assert.ok(html.includes(tenu), `${page} : « ${tenu} » absent`);
    const e = ecartsPage(html.replace(tenu, fautif));
    assert.ok(e.some((x) => x.startsWith(motif)), `${page} : « ${fautif} » remis, « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
  // Les trous de la revue, ajoutés en fin de prose d'une page propre.
  const page = lire('code-review-graph');
  for (const [fautif, motif] of [
    ['risk .65', 'point décimal'], ['6,000, puis', 'milliers séparés par une virgule'], ['Résultat!2', 'signe collé'],
    ['€  0,10', 'symbole monétaire'], [`https://example.test/a${NBSP}${NBSP}/b`, 'insécable dans une URL'],
    ['x2.5', 'point décimal'], ['2 TB', 'nombre séparé de son unité'],
  ]) {
    const e = ecartsPage(page.replace('</main>', `<p>Ajout ${fautif} fin.</p></main>`));
    assert.ok(e.some((x) => x.startsWith(motif)), `« ${fautif} » ajouté, « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
});

test('L138 — les faux positifs de la revue, ajoutés à une page propre, la laissent verte', () => {
  const page = lire('code-review-graph');
  for (const juste of [
    `en 2,125 secondes`, `l'API kodza.dev/api/stars`, `voir https://example.test/docs${FINE}!`, `<img alt="a > b : 6.1k" src="x.png">`,
    `<a title="x 2 200 y">lien</a>`, 'HTTP/1.1', 'le 2026-12-04T10:30:00.000Z', `avec <code>x</code>${NBSP}: oui`,
  ]) {
    assert.deepEqual(ecartsPage(page.replace('</main>', `<p>Ajout ${juste} fin.</p></main>`)), [], `« ${juste} »`);
  }
});
