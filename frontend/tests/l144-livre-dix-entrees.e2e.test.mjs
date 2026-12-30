/**
 * L144 — la page du livre de bord reste utilisable avec dix entrées (site CONSTRUIT : `npx astro build` avant).
 * À 390 et 1440 px, sans puis avec barres de défilement classiques (`--hide-scrollbars` retiré, comme L60).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser, lancement } from './lib/e2e-dist.mjs';
import { fixerHorloge } from './lib/horloge.mjs';
import { ENTRIES } from '../src/data/livre-de-bord.ts';
import { entryId } from '../src/lib/livre-de-bord.ts';

test('chaque lien vers une carte d’outil mène à une ancre construite de Tools tested', () => {
  const html = readFileSync(join(DIST, 'case-studies', 'index.html'), 'utf8');
  const ancres = ENTRIES.flatMap((e) => [...e.appris, ...e.fabrique, ...e.teste])
    .flatMap((p) => p.liens ?? []).map((l) => l.href).filter((h) => h.startsWith('/case-studies#'));
  assert.ok(ancres.length >= 22, `${ancres.length} liens vers une carte`);
  for (const h of ancres) assert.ok(html.includes(`id="${h.split('#')[1]}"`), `ancre absente : ${h}`);
});

for (const barres of [false, true]) {
  test(`dix entrées, ${barres ? 'avec' : 'sans'} barres classiques : sommaire utilisable, aucun défilement latéral`, async (t) => {
    const env = await setupBrowser(t);
    if (!env) return;
    let browser = env.browser;
    if (barres) {
      const { chromium } = createRequire(new URL('../package.json', import.meta.url))('playwright-core');
      browser = fixerHorloge(await chromium.launch(lancement({ ignoreDefaultArgs: ['--hide-scrollbars'] }))); // L145 : jamais à la date réelle
      t.after(() => browser.close());
    }
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
      await page.goto(`${env.base}/livre-de-bord/`, { timeout: 60_000 });
      const m = await page.evaluate(() => {
        const d = document.documentElement;
        const nav = document.querySelector('.book-weeks');
        const n = nav.getBoundingClientRect();
        const liens = [...nav.querySelectorAll('a')].map((a) => {
          const r = a.getBoundingClientRect();
          return { href: a.getAttribute('href'), left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        });
        return { barre: innerWidth - d.clientWidth, cote: d.scrollWidth - d.clientWidth, nav: { left: n.left, right: n.right }, liens };
      });
      const ou = `${width} px`;
      if (barres) assert.ok(m.barre > 0, `${ou} : pas de barre classique, mesure sans objet`);
      assert.ok(m.cote <= 0, `${ou} : défilement latéral de ${m.cote} px`);
      assert.deepEqual(m.liens.map((l) => l.href), ENTRIES.map((e) => `#${entryId(e)}`), ou);
      assert.ok(m.liens.length >= 10, `${ou} : ${m.liens.length} semaines`);
      m.liens.forEach((l, i) => {
        assert.ok(l.left >= m.nav.left && l.right <= m.nav.right, `${ou} : ${l.href} sort du sommaire`);
        assert.ok(l.bottom - l.top >= 44, `${ou} : ${l.href} haut de ${l.bottom - l.top} px`);
        for (const a of m.liens.slice(i + 1))
          assert.ok(l.right <= a.left || a.right <= l.left || l.bottom <= a.top || a.bottom <= l.top, `${ou} : ${l.href} recouvre ${a.href}`);
      });
      // Au clic, le titre de la semaine est visible et n'est pas caché par l'en-tête collant.
      for (const l of m.liens) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.locator(`.book-weeks a[href="${l.href}"]`).click();
        await page.waitForFunction((id) => {
          const h = document.querySelector(`${id} h2`).getBoundingClientRect();
          if (h.top < 0 || h.bottom > innerHeight) return false;
          const vu = document.elementFromPoint(h.left + 5, h.top + h.height / 2);
          return !!vu?.closest(`${id} h2`);
        }, l.href, { timeout: 5000 }).catch(() => assert.fail(`${ou} : titre de ${l.href} caché après le clic`));
      }
      await page.close();
    }
  });
}
