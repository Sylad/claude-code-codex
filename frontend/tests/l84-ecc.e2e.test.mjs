// L84 — ECC (everything-claude-code) au catalogue Tools tested et son étude de cas /case-studies/ecc/,
// d'après le banc d'essai du 2026-11-23 (verdict reject + watchlist). Chiffres repris du rapport seulement :
// tout nombre affiché par la fiche ou la page doit figurer dans NOMBRES_DU_RAPPORT, relevés à la main dans le
// rapport du banc. Les tests de page lisent dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser } from './lib/e2e-dist.mjs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';

const fiche = () => testedTools.find((t) => t.id === 'ecc');

// Nombres présents dans le rapport du banc (écrits comme dans le rapport, virgule décimale).
const NOMBRES_DU_RAPPORT = new Set([
  '2026', '11', '23', '19', '309', '4', '2.2.3', // dépôt, date, étoiles, commit 4adeee6, version
  '72', '328', '99', '122', '28', '54', '62', '6', '33', '46', '8', '20', // inventaire
  '21', '44', '84', '174', '16,3', '25,5', '600', // coût en contexte
  '52', '38', '0,21', '37', '40', '45', '96', '12,42', '177', '15', '80', '2', '10', // évaluation GateGuard
  '13', '75', '100', '2.25', '11', '3,8', '3', '1', '5', '2.0.0', '67', '281', '94', '31', '736', '1', // méthode, cadence v1, versions
]);

/** « 0,21. » → « 0,21 » : points et virgules retirés aux deux bouts, sans expression régulière. */
function sansPonctuationAuxBords(m) {
  let d = 0;
  let f = m.length;
  while (d < f && (m[d] === '.' || m[d] === ',')) d++;
  while (f > d && (m[f - 1] === '.' || m[f - 1] === ',')) f--;
  return m.slice(d, f);
}

/** Nombres d'un texte (entiers, décimaux à virgule, versions à points), hors identifiants mêlant lettres et chiffres. */
function nombres(texte) {
  return texte.split(/[^\p{L}\p{N}.,]+/u)
    .map(sansPonctuationAuxBords)
    .filter((m) => m !== '' && [...m].every((c) => (c >= '0' && c <= '9') || c === '.' || c === ',')
      && /\d$/.test(m) && !/[.,][.,]/.test(m))
    .map((m) => (/^0\d+$/.test(m) ? String(Number(m)) : m)); // numéros « 01 », « 02 » des leçons
}
const inventes = (texte) => [...new Set(nombres(texte))].filter((n) => !NOMBRES_DU_RAPPORT.has(n));

test('L84 — le contrôle des nombres voit un chiffre inventé et laisse passer ceux du rapport', () => {
  assert.deepEqual(inventes('72 agents, 328 skills, p = 0,21, v2.2.3'), []);
  assert.deepEqual(inventes('73 agents, p = 0,22, 4adeee6, 03'), ['73', '0,22']);
  assert.deepEqual(inventes('07'), ['7']);
});

test('L84 — fiche ECC : source, licence, statut, étude de cas, verdict', () => {
  const t = fiche();
  assert.ok(t, 'fiche ecc absente du catalogue');
  assert.equal(t.url, 'https://github.com/affaan-m/ECC');
  assert.equal(t.license, 'MIT');
  assert.equal(t.status, 'tested');
  assert.equal(t.caseStudyHref, '/case-studies/ecc');
  assert.match(t.description, /Testé 2026-11-23 \(v2\.2\.3, 309\u00a0k étoiles, MIT, dernier push le jour même\)/); // push du 23-11 (revue de L126)
  assert.match(t.description, /Verdict\u00a0: reject \+ watchlist/);
  for (const re of [/72 agents/, /328 skills/, /28 hooks/, /21\u00a0k tokens/, /p = 0,21/, /\+37\u00a0%/, /\+40\u00a0%/,
    /`includeCoAuthoredBy: false`/, /Co-Authored-By/, /aucune mesure/i]) {
    assert.match(t.description, re, String(re));
  }
});

// L146 : le relevé commun du 30-12 suit le test du 23-11 ; la carte porte donc ses étoiles.
test('L84 — badge daté : jamais un relevé commun antérieur au test', () => {
  const t = fiche();
  assert.ok(TOOLS_SURVEYED_AT >= '2026-11-23', 'le badge ★ daterait d’avant le test');
  assert.ok(t.stars > 309_000, 'étoiles du relevé commun absentes ou antérieures au test');
  assert.ok(t.lastPush <= TOOLS_SURVEYED_AT, 'dernier push du relevé commun absent ou postérieur au relevé');
  assert.equal(t.releveBanc, undefined, 'relevé du banc dépassé par le relevé commun');
});

test('L84 — fiche : aucun nombre hors du rapport', () => {
  assert.deepEqual(inventes(fiche().description), []);
});

const PRIVE = [/big-blue|mini-blue|dark-blue|mobi-blue/i, /\bL\d{2,}\b/, /\bD-\d+/, /compte pro/i,
  /\/home\/|~\/|\btmp\/|fakehome|ecc-sandbox/, /sylvain|sladoire/i, /cadence run|cadence2|raf\b/];

test('L84 — rien de privé dans la fiche', () => {
  const t = fiche();
  const tout = [t.name, t.author, t.description, ...t.tags].join(' ');
  for (const re of PRIVE) assert.doesNotMatch(tout, re, String(re));
});

const html = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8');
const texteDe = (h) => h.split('<').map((m) => m.slice(m.indexOf('>') + 1)).join(' ')
  .replaceAll('&nbsp;', ' ').replaceAll(' ', ' ').replaceAll('&#39;', "'").replaceAll('&amp;', '&')
  .split(/\s/).filter(Boolean).join(' ');
const main = (h) => h.slice(h.indexOf('<main'), h.indexOf('</main>'));

test('L84 — /case-studies/ : la carte ECC mène à son étude de cas', () => {
  const h = html('case-studies');
  assert.match(h, /href="\/case-studies\/ecc"/);
  assert.match(texteDe(h), /ECC \(everything-claude-code\)/);
});

test('L84 — /case-studies/ecc/ : verdict, chiffres du banc, leçons, conditions de réévaluation', () => {
  assert.ok(existsSync(join(DIST, 'case-studies', 'ecc', 'index.html')), 'page absente de dist');
  const h = main(html('case-studies/ecc'));
  const t = texteDe(h);
  // L125 : la date est celle du dernier changement du texte (6c20a07 et L125, 2 décembre 2026), pas celle du banc.
  assert.match(t, /Mis à jour le 2 décembre 2026/);
  // L125 : le titre de section ne dit pas « à reprendre » alors que deux leçons sont dites écartées (QA de L84).
  assert.doesNotMatch(t, /Leçons à reprendre/);
  // La date du banc reste dite, à côté de la version testée.
  assert.match(t, /Version testée : 2\.2\.3 \(commit 4adeee6\), au banc d'essai du 23 novembre 2026/);
  assert.match(h, /href="https:\/\/github\.com\/affaan-m\/ECC"/);
  for (const titre of ['Pourquoi le tester', 'Ce qu\'on a testé', 'Ce que contient ECC', 'Agents : de l\'orchestration sans mesure',
    'Verdict', 'Ce qu\'ECC enseigne (3)', 'Watchlist']) {
    assert.match(h, new RegExp(`<h2\\b[^>]*>\\s*${titre.replace(/[()+]/g, '\\$&').replace(/ (?=[:;?!])/g, '\\s')}\\s*</h2>`), `h2 « ${titre} »`);
  }
  for (const re of [/72 agents/, /328 skills/, /28 hooks/, /21 k tokens/, /44 k/, /p = 0,21/, /\+37 %/, /\+40 %/,
    /52 % contre 38 %/, /3,8 fois plus lent/, /reject \+ watchlist/, /includeCoAuthoredBy: false/]) {
    assert.match(t, re, String(re));
  }
  // L'écho de cadence v1 renvoie à la page qui porte la mesure.
  assert.match(h, /href="\/case-studies\/pourquoi-cadence\/"/);
  // Revue L84 : les mécanismes proposés par le banc ont été écartés du plan de cadence (L813, L814) ;
  // la page ne dit pas que cadence les a repris.
  assert.doesNotMatch(t, /[Rr]epris(e)? pour (le banc de )?cadence/);
  assert.doesNotMatch(t, /garde sa méthode/);
  assert.equal((t.match(/retenue, puis écartée/g) ?? []).length, 2);
  // Le lancement d'office vient des agents et de leur règle, pas du README.
  assert.doesNotMatch(t, /README annonce des agents/);
  // Inventaire impair en 2 colonnes : la dernière carte couvre la ligne (pas de trou, revue UX L84 m1).
  assert.match(h, /sm:odd:last:col-span-2/);
  // Quatre conditions de réévaluation, comme le rapport.
  const watch = h.slice(h.search(/<h2\b[^>]*>\s*Watchlist/));
  assert.equal((watch.match(/data-condition/g) ?? []).length, 4);
});

test('L84 — /case-studies/ecc/ : aucun nombre hors du rapport, rien de privé', () => {
  const t = texteDe(main(html('case-studies/ecc')));
  assert.deepEqual(inventes(t), []);
  for (const re of PRIVE) assert.doesNotMatch(t, re, String(re));
});

test('L84 — /case-studies/ecc/ : l\'inventaire en deux colonnes ne laisse pas de trou (revue UX m1)', async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  for (const largeur of [390, 640, 1280]) {
    const page = await env.browser.newPage({ viewport: { width: largeur, height: 900 } });
    await page.goto(`${env.base}/case-studies/ecc/`);
    const r = await page.evaluate(() => {
      const dl = document.querySelector('main dl').getBoundingClientRect();
      const cartes = [...document.querySelectorAll('main dl > div')].map((c) => c.getBoundingClientRect());
      return { dl: dl.width, derniere: cartes.at(-1).width, scroll: document.documentElement.scrollWidth, vue: innerWidth };
    });
    assert.ok(Math.abs(r.derniere - r.dl) <= 1, `${largeur} px : la dernière carte (${r.derniere}) couvre la grille (${r.dl})`);
    assert.ok(r.scroll <= r.vue, `${largeur} px : pas de défilement horizontal`);
    await page.close();
  }
});
