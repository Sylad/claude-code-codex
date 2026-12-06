// L136 — Tools tested (/case-studies/ et /en/case-studies/) : le nom de chaque outil se lit en entier, jamais coupé
// par des points de suspension (WCAG 1.4.4 : texte agrandi à 200 % sans perte de contenu). Constat de la revue UX
// de L126 : à 320 px en texte 200 %, 19 titres finissaient en « … » (classe `truncate` sur le h4). Le nom passe
// désormais à la ligne, et se coupe au besoin n'importe où plutôt que de déborder de sa carte.
// Site CONSTRUIT (`npx astro build` avant ; « skip » sans playwright-core ni Chromium).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageReady } from './lib/e2e-dist.mjs';
import { testedTools } from '../src/data/tools-tested.ts';

const LARGEURS = [320, 390, 600, 840, 1280];
const TAILLES = ['100%', '200%'];

async function ouvrir(env, width, taille, route) {
  const context = await env.browser.newContext({ viewport: { width, height: 800 } });
  await context.route(/\.woff2(\?|$)/, (r) => r.abort());
  const page = await context.newPage();
  await page.addInitScript((t) => {
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = `html{font-size:${t} !important}`;
      document.head.append(s);
    });
  }, taille);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  return { context, page };
}

// Titres d'outil coupés (ellipse, débordement masqué) ou sortant de leur carte, sur la page ouverte.
const titresCoupes = (page) => page.locator('article[id^="outil-"] h4').evaluateAll((hs) => hs.flatMap((h) => {
  const carte = h.closest('article').getBoundingClientRect();
  const lien = h.querySelector('a') ?? h;
  const r = lien.getBoundingClientRect();
  const s = getComputedStyle(h);
  const motifs = [
    s.textOverflow === 'ellipsis' && 'text-overflow: ellipsis',
    s.whiteSpace === 'nowrap' && 'white-space: nowrap',
    h.scrollWidth > h.clientWidth + 1 && `déborde de ${h.scrollWidth - h.clientWidth} px`,
    (r.left < carte.left - 0.5 || r.right > carte.right + 0.5) && 'sort de la carte',
  ].filter(Boolean);
  return motifs.length ? [`${h.textContent.trim()} (${motifs.join(', ')})`] : [];
}));

for (const route of ['/case-studies/', '/en/case-studies/']) {
  test(`L136 — ${route} : chaque nom d’outil se lit en entier, sans « … » (320 à 1280 px, texte 100 et 200 %)`, { timeout: 600_000 }, async (t) => {
    const env = await setupBrowser(t);
    if (!env) return;
    const ecarts = [];
    for (const width of LARGEURS) {
      for (const taille of TAILLES) {
        const { context, page } = await ouvrir(env, width, taille, route);
        const n = await page.locator('article[id^="outil-"] h4').count();
        assert.equal(n, testedTools.length, `${width} px, texte ${taille} : ${n} titres`);
        ecarts.push(...(await titresCoupes(page)).map((e) => `${width} px, texte ${taille} : ${e}`));
        await context.close();
      }
    }
    assert.deepEqual(ecarts, []);
  });
}

test('L136 — le contrôle rougit sur un titre tronqué (classe truncate remise)', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page } = await ouvrir(env, 320, '200%', '/case-studies/');
  await page.evaluate(() => document.querySelectorAll('article[id^="outil-"] h4').forEach((h) => {
    h.style.whiteSpace = 'nowrap'; h.style.overflow = 'hidden'; h.style.textOverflow = 'ellipsis';
    h.style.overflowWrap = 'normal';
  }));
  const coupes = await titresCoupes(page);
  await context.close();
  assert.ok(coupes.length >= 10, `${coupes.length} titres repérés coupés`);
});
