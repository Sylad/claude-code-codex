// L91 — rédaction de /videos (revue UX de L90), mesurée sur le site CONSTRUIT
// (`npx astro build` avant ; « skip » du test navigateur sans playwright-core/Chromium). Avant L91 :
//  1. les cartes BenBK et Julien Snsn disaient « suivie par Sylvain » ET « Recommandation de Sylvain » (Nielsen 8) ;
//  2. l'encadré mêlait « suivies par Sylvain » et « on liste celles qu'on regarde » (Nielsen 4) ;
//  3. la revue notait qu'à 390 px cocher un filtre faisait remonter son libellé de 435 px. Mesure de L91
//     (getBoundingClientRect avant/après) : le filtre visible ne bouge pas ; le saut venait du clic de l'outil
//     de mesure, qui fait d'abord défiler un filtre hors de l'écran jusqu'au milieu de la fenêtre (sous la
//     ligne de flottaison à 390 × 844, le filtre est à ~900 px du haut). Le test touche donc le filtre là où
//     il est vu (souris aux coordonnées, sans défilement automatique) et vérifie qu'il reste en place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser, pageReady, settleAfterScroll } from './lib/e2e-dist.mjs';

const main = () => {
  const h = readFileSync(join(DIST, 'videos', 'index.html'), 'utf8');
  return h.slice(h.indexOf('<main'), h.lastIndexOf('</main>')).replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ');
};

test('L91 (1, 2) — « Sylvain » une fois par carte, encadré à la troisième personne', () => {
  const m = main();
  assert.doesNotMatch(m, /suivies? par Sylvain/);
  assert.doesNotMatch(m, /\bon liste\b|qu'on regarde/);
  assert.match(m, /Sylvain liste celles qu'il regarde réellement/);
  // Chaque description de carte rendue qui recommande : « Sylvain » une seule fois (5 cartes françaises).
  const descriptions = [...m.matchAll(/>([^<>]*Recommandation de Sylvain\.)</g)].map((x) => x[1]);
  assert.equal(descriptions.length, 5, descriptions.join('\n'));
  for (const d of descriptions) assert.equal(d.match(/Sylvain/g).length, 1, d);
});

// L130 — l'espace avant le tiret de l'encadré reste insécable : sans lui, « — pas une couverture… »
// peut ouvrir une ligne au téléphone. Lu dans le HTML brut (`main()` replie \u00a0 en espace ordinaire).
test('L130 — encadré : espace insécable avant le tiret après « recommandations personnelles »', () => {
  const h = readFileSync(join(DIST, 'videos', 'index.html'), 'utf8');
  assert.match(h, /recommandations personnelles<\/strong>(?:&nbsp;|&#160;|&#xa0;|\u00a0)— pas une couverture/i);
});

// L91 (3), élargi par L130 : cocher une pastille de type (« Chaîne ») faisait apparaître sa coche (14 px + écart
// de 6 px) et poussait ses voisines (« Vidéo » +20 px à droite, à 390 et 1280 px). La place de la coche est
// désormais réservée à l'état inactif. On mesure TOUS les filtres visibles (x et y) avant et après chaque toucher,
// à 390 px (filtre vu en bas, au milieu et en haut de l'écran) et à 1280 px.
const LARGEURS = [
  [390, 844, [760, 400, 90]],
  [1280, 800, [400]],
];
const filtresDe = (page) => [
  ['Officiel Anthropic', () => page.getByLabel('Officiel Anthropic')],
  ['En français uniquement', () => page.getByLabel('En français uniquement')],
  ['Chaîne', () => page.getByRole('button', { name: /^Chaîne/ })],
  ['Vidéo', () => page.getByRole('button', { name: /^Vidéo/ })],
];

// Position à l'écran de chaque filtre (pastille, ou libellé qui porte la case).
async function mesurer(filtres) {
  const r = {};
  for (const [nom, trouver] of filtres) {
    r[nom] = await trouver().evaluate((e) => {
      const b = (e.closest('label') ?? e).getBoundingClientRect();
      return { x: b.x, y: b.y, l: b.width, h: b.height };
    });
  }
  return r;
}

// Écarts entre deux mesures, pour les filtres visibles (au moins en partie dans la fenêtre) avant le toucher.
function deplacements(avant, apres, hauteur, ou) {
  const ecarts = [];
  for (const [autre, a] of Object.entries(avant)) {
    if (a.y + a.h <= 0 || a.y >= hauteur) continue;
    const b = apres[autre];
    for (const k of ['x', 'y', 'l', 'h']) {
      if (Math.abs(b[k] - a[k]) > 0.5) ecarts.push(`${ou} : « ${autre} » ${k} ${a[k].toFixed(1)} → ${b[k].toFixed(1)}`);
    }
  }
  return ecarts;
}

// Place le filtre `nom` à `pos` px du haut de la fenêtre, le touche là où il est vu (souris aux coordonnées,
// sans défilement automatique) et renvoie les déplacements de tous les filtres visibles.
async function toucher({ page, base, filtres, hauteur }, nom, pos) {
  const ou = `${page.viewportSize().width} px, ${nom} coché @${pos}`;
  await page.goto(`${base}/videos/`, { waitUntil: 'networkidle' });
  await pageReady(page);
  const h = await filtres.find(([n]) => n === nom)[1]().elementHandle();
  const cible = await h.evaluateHandle((e) => e.closest('label') ?? e);
  await cible.evaluate((e, pos) => scrollBy(0, e.getBoundingClientRect().top - pos), pos);
  await settleAfterScroll(page);
  const avant = await mesurer(filtres);
  const [x, y] = await cible.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + 12, r.y + r.height / 2]; });
  await page.mouse.click(x, y);
  await settleAfterScroll(page);
  const coche = await h.evaluate((e) => (e.type === 'checkbox' ? e.checked : e.getAttribute('aria-pressed') === 'true'));
  const ecarts = deplacements(avant, await mesurer(filtres), hauteur, ou);
  if (!coche) ecarts.push(`${ou} : le toucher n'a pas coché le filtre`);
  return ecarts;
}

test('L91 (3) / L130 — cocher un filtre ne déplace aucun filtre visible (390 et 1280 px)', { timeout: 180_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const ecarts = [];
  for (const [largeur, hauteur, positions] of LARGEURS) {
    const context = await env.browser.newContext({ viewport: { width: largeur, height: hauteur } });
    const page = await context.newPage();
    const filtres = filtresDe(page);
    const essais = filtres.flatMap(([nom]) => positions.map((pos) => [nom, pos]));
    for (const [nom, pos] of essais) {
      ecarts.push(...(await toucher({ page, base: env.base, filtres, hauteur }, nom, pos)));
    }
    await context.close();
  }
  assert.deepEqual(ecarts, []);
});
