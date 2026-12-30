// L74 — le texte en couleur accent (orangé : surtitres h2 de 12 px, liens, codes, chiffres…) posé
// sur l'image de fond FIXE doit rester ≥ 4,5:1 (WCAG 1.4.3) partout, y compris quand le défilement
// l'amène en haut de la fenêtre, là où l'image est la plus claire. Avant L74 : 2,11–2,37:1 sur
// /case-studies/cadence et /case-studies/pourquoi-cadence (revue UX de L73).
//
// Méthode : TOUTES les pages construites (trouvées dans dist), à 1440 (ici) et 390 px
// (l74-contraste-accent-390.e2e.test.mjs ; mesure commune : lib/accents.mjs). Dans <main> et le pied
// de page, chaque texte de couleur orangée qui n'est pas sur une surface opaque (carte, bouton) est
// trouvé par sa couleur CALCULÉE (pas par ses classes : un lien colore aussi via `[&_a]:text-claude`) ;
// un exemplaire par forme (balise + classes sur 3 niveaux). Chacun est amené à 72, 180 et 320 px du haut
// de la fenêtre, et mesuré au PIRE PIXEL : chaque pixel de glyphe contre le fond sous lui ET autour de
// lui (1 px CSS, `ring: 2` en capture ×2) — un halo ou une ombre ne compte que s'il couvre le bord.
// Lit le site CONSTRUIT : lancer `npx astro build` avant. « skip » sans playwright-core/Chromium.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, worstPixelContrast } from './lib/e2e-dist.mjs';
import { balayerAccents } from './lib/accents.mjs';

test('L74 — texte orangé sur le fond fixe ≥ 4,5:1 au pire pixel, toutes les pages, 1440 px, en haut de fenêtre', { timeout: 900_000 }, (t) => balayerAccents(t, 1440));

// Revue L74 r1 : « → Case study » (liens orangés des cartes de /case-studies/, surface opaque
// bg-paper-elevated, donc hors du test ci-dessus) mesurait 4,31:1 en text-claude/80.
test('L74 — liens « Case study » des cartes de /case-studies/ ≥ 4,5:1 au pire pixel, 1440 et 390 px', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  let mesures = 0;
  let pire = Infinity;
  for (const width of [1440, 390]) {
    const context = await env.browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto(`${env.base}/case-studies/`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const n = await page.evaluate(() => {
      let i = 0;
      for (const a of document.querySelectorAll('main a')) {
        if (/case study/i.test(a.textContent) && a.getClientRects().length) a.dataset.l74cs = String(i++);
      }
      return i;
    });
    assert.ok(n >= 5, `${n} liens « Case study » trouvés à ${width} px`);
    for (let k = 0; k < n; k++) {
      const sel = `[data-l74cs="${k}"]`;
      await page.locator(sel).scrollIntoViewIfNeeded();
      const { worst, glyphs } = await worstPixelContrast(page, sel);
      if (glyphs === 0) { failures.push(`@${width}px lien ${k} non mesuré (${glyphs} pixels de glyphe)`); continue; }
      mesures++;
      pire = Math.min(pire, worst);
      if (worst < 4.5) failures.push(`@${width}px lien ${k} : ${worst.toFixed(2)}:1`);
    }
    await context.close();
  }
  t.diagnostic(`${mesures} mesures, pire ${pire.toFixed(2)}:1`);
  assert.deepEqual(failures, []);
});
