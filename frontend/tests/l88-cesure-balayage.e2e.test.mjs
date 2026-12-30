// L88, L150 — le balayage de la césure (toutes les pages, 3 largeurs, 5 tailles de texte), dans son propre
// fichier pour tourner en même temps que les autres cas. Attendus et oracle : l'en-tête de
// l88-cesure.e2e.test.mjs. Lit le site CONSTRUIT : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser } from './lib/e2e-dist.mjs';
import { verifierCoupures } from './lib/coupures.mjs';
import { largeursEtRoutes, pagesDeFront } from './lib/de-front.mjs';
import { ROUTES, ouvrir, shyLisibles, taille } from './lib/cesure-pages.mjs';

const LARGEURS = [320, 390, 768];
const TAILLES = [100, 125, 150, 175, 200];

test('aucun mot coupé sans trait, aucune césure inutile ni trop courte, aucun U+00AD lisible ni défilement latéral — 320, 390 et 768 px, texte de 100 à 200 %', { timeout: 1_500_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const fautes = [];
  const exemptees = new Set();
  await pagesDeFront(env.browser, {}, largeursEtRoutes(LARGEURS, ROUTES), async (page, { width, route }) => {
    await page.setViewportSize({ width, height: 844 });
    await ouvrir(page, `${env.base}${route}`);
    for (const n of TAILLES) {
      await taille(page, n);
      const ici = `${route} @${width}px ${n} %`;
      // Un nom (commande, chemin) dans un îlot Vue hors titre : le script n'y touche pas au DOM (Vue le
      // réécrit), sa coupure reste celle d'overflow-wrap ; de même pour une ponctuation seule (« -- » d'une
      // option) dans un îlot, hors du champ de la revue r2. Compté à part, pas jugé.
      const ex = [];
      const f = await verifierCoupures(page, { exempter: (c) => (c.nom || c.ponctuation) && c.ilot && !c.titre, exemptees: ex });
      for (const x of ex) exemptees.add(`${route} ${x}`);
      const suite = f.length > 5 ? ` (+${f.length - 5})` : '';
      if (f.length) fautes.push(`${ici} : ${f.slice(0, 5).join(' ; ')}${suite}`);
      const shy = await page.evaluate(shyLisibles);
      if (shy) fautes.push(`${ici} : ${shy} U+00AD dans le texte lisible`);
      const deborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (deborde > 0) fautes.push(`${ici} : défilement latéral de ${deborde} px`);
    }
  });
  t.diagnostic(`noms coupés sans trait dans un îlot Vue (non jugés) : ${exemptees.size}`);
  assert.deepEqual(fautes, []);
});
