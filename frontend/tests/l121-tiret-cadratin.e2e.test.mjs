// L121 — à 320 px 175 % et 768 px 200 %, « solved—now » et « sécurité—restent » (/learning, /en/learning,
// flux rafraîchis le 30-11) se coupaient AVANT le tiret cadratin collé (UAX #14, classe B2) : le mot perdait
// son tiret sans trait. Le script de césure (src/lib/cesure.mjs) césurait alors le mot (« sol-ved— »), trait
// jamais dessiné puisque la ligne se coupait avant le tiret.
// Attendu : l'oracle (tests/lib/coupures.mjs) voit toujours la coupure avant le tiret comme une faute « sans
// trait » et permet la coupure après lui ; le script, chargé seul sur une page d'essai, fait couper la ligne
// après le tiret (ou passer le mot entier à la ligne) sans césurer le mot.
// Le parcours de toutes les pages construites reste dans tests/l88-cesure-balayage.e2e.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setupBrowser } from './lib/e2e-dist.mjs';
import { verifierCoupures } from './lib/coupures.mjs';

const POLICE = 'font:20px/1.4 sans-serif';
// Les règles de global.css que le script suppose (L88).
const CSS = '[data-cesure]{hyphens:auto;hyphenate-limit-chars:6 3 3}[data-cesure-colle]{white-space:nowrap}'
  + '[data-cesure-copie]{font-size:0;line-height:0;letter-spacing:0;white-space:nowrap}';

// Largeur d'un texte dans la police du bloc (+ 4 px) : la ligne tient ce texte et pas plus.
function largeur(page, texte) {
  return page.evaluate(([tx, police]) => {
    const s = document.createElement('span');
    s.style.cssText = `${police};white-space:pre`;
    s.textContent = tx;
    document.body.append(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return Math.ceil(w) + 4;
  }, [texte, POLICE]);
}

// Page d'essai : un titre de la largeur donnée, coupé comme le site (overflow-wrap: anywhere).
async function pageDEssai(page, texte, l) {
  await page.setContent(`<html lang="en"><head><style>${CSS}</style></head><body style="margin:0;background:#111;color:#eee;${POLICE}"></body></html>`);
  await page.evaluate(([tx, w]) => {
    const h = document.createElement('h3');
    h.style.cssText = `width:${w}px;overflow-wrap:anywhere;font:inherit;margin:0`;
    h.textContent = tx;
    document.body.append(h);
  }, [texte, l]);
}

// Le script et ses modules (L137 : cesure.mjs importe cesure-texte.mjs et cesure-signes.mjs), dépendances d'abord.
const SOURCES = ['cesure-texte.mjs', 'cesure-signes.mjs', 'cesure.mjs']
  .map((f) => [f, readFileSync(fileURLToPath(new URL(`../src/lib/${f}`, import.meta.url)), 'utf8')]);

// Chaque module est servi par une URL blob:, ses imports relatifs pointés vers celles de ses dépendances ; un
// import relatif laissé tel quel ne se résout pas depuis une URL blob: et fait échouer le chargement.
async function lancerScript(page) {
  await page.evaluate(async (sources) => {
    const urls = {};
    for (const [nom, source] of sources) {
      const resolu = source.replace(/from '\.\/([\w-]+\.mjs)'/g, (_, dep) => `from '${urls[dep]}'`);
      urls[nom] = URL.createObjectURL(new Blob([resolu], { type: 'text/javascript' }));
    }
    window.__marquer = (await import(urls['cesure.mjs'])).marquerCesures;
  }, SOURCES);
  await page.evaluate(() => window.__marquer(document.body));
}

test('l\'oracle voit la coupure avant un tiret cadratin collé, permet celle d\'après', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const page = await env.browser.newPage({ viewport: { width: 600, height: 600 } });
  await pageDEssai(page, 'Coding solved—now', await largeur(page, 'Coding solved'));
  const avant = await verifierCoupures(page);
  assert.ok(avant.some((x) => /^sans trait « solved\|—now »/.test(x)), `coupure avant le tiret cadratin : ${avant}`);
  await pageDEssai(page, 'Coding solved—now', await largeur(page, 'Coding solved—'));
  assert.deepEqual(await verifierCoupures(page), [], 'coupure après le tiret cadratin');
  await page.close();
});

test('L121 : un mot suivi d\'un tiret cadratin collé ne se coupe pas avant le tiret', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const page = await env.browser.newPage({ viewport: { width: 600, height: 600 } });
  for (const [texte, avant] of [['Coding is solved—now what', 'Coding is solved'], ['perf, sécurité—restent essentiels', 'perf, sécurité']]) {
    await pageDEssai(page, texte, await largeur(page, avant));
    // Témoin : sans le script, la page d'essai reproduit la coupure fautive.
    const brut = await verifierCoupures(page);
    assert.ok(brut.some((x) => /^sans trait .*\|—/.test(x)), `${texte} : la page d'essai ne coupe pas avant le tiret (${brut})`);
    await lancerScript(page);
    assert.deepEqual(await verifierCoupures(page), [], `${texte} après le script`);
    const pose = await page.evaluate(() => ({
      colle: [...document.querySelectorAll('[data-cesure-colle]')].map((e) => e.textContent),
      cesure: document.querySelectorAll('[data-cesure], [data-cesure-vu]').length,
    }));
    assert.equal(pose.cesure, 0, `${texte} : mot césuré au lieu d'être collé à son tiret`);
    assert.equal(pose.colle.length, 1, `${texte} : ${JSON.stringify(pose.colle)}`);
    assert.match(pose.colle[0], /^\p{L}—$/u);
  }
  await page.close();
});
