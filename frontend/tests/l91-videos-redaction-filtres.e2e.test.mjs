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

test('L91 (3) — 390 px : cocher un filtre visible ne déplace pas son libellé', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const ecarts = [];
  const filtres = [
    ['Officiel Anthropic', () => page.getByLabel('Officiel Anthropic')],
    ['En français uniquement', () => page.getByLabel('En français uniquement')],
    ['Chaîne', () => page.getByRole('button', { name: /^Chaîne/ })],
    ['Vidéo', () => page.getByRole('button', { name: /^Vidéo/ })],
  ];
  for (const [nom, trouver] of filtres) {
    // Libellé vu en bas, au milieu et en haut de l'écran.
    for (const pos of [760, 400, 90]) {
      await page.goto(`${env.base}/videos/`, { waitUntil: 'networkidle' });
      await pageReady(page);
      const h = await trouver().elementHandle();
      const cible = await h.evaluateHandle((e) => e.closest('label') ?? e);
      await cible.evaluate((e, pos) => scrollBy(0, e.getBoundingClientRect().top - pos), pos);
      await settleAfterScroll(page);
      const avant = await cible.evaluate((e) => e.getBoundingClientRect().top);
      const [x, y] = await cible.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + 12, r.y + r.height / 2]; });
      await page.mouse.click(x, y);
      await settleAfterScroll(page);
      const coche = await h.evaluate((e) => (e.type === 'checkbox' ? e.checked : e.getAttribute('aria-pressed') === 'true'));
      const apres = await cible.evaluate((e) => e.getBoundingClientRect().top);
      if (!coche) ecarts.push(`${nom} @${pos} : le toucher n'a pas coché le filtre`);
      if (Math.abs(apres - avant) > 1) ecarts.push(`${nom} @${pos} : libellé déplacé de ${apres - avant} px`);
    }
  }
  await context.close();
  assert.deepEqual(ecarts, []);
});
