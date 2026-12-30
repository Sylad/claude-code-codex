// L150 — les tests d'un même fichier partagent un navigateur et un serveur (`setupBrowser`), sans rien se
// transmettre : un contexte laissé ouvert par un test est refermé à sa fin, son stockage et son horloge ne
// passent pas au suivant. Lit le site CONSTRUIT (`npx astro build` avant).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser } from './lib/e2e-dist.mjs';
import { ETATS_REVUE, HORLOGE_PAR_DEFAUT } from './lib/horloge.mjs';

// Le jour laissé par le premier test n'est jamais celui du second : l'autre état que celui du passage
// (`CCC_ETAT_REVUE`, « à jour » par défaut), pour que la règle se voie aussi quand tout est rejoué « en retard ».
const AUTRE_JOUR = Object.values(ETATS_REVUE).find((ms) => ms !== HORLOGE_PAR_DEFAUT);

const jour = (page) => page.evaluate(() => new Date().toISOString().slice(0, 10));
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
let premier;

const laisserDesTraces = async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ horloge: AUTRE_JOUR });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`);
  await page.evaluate(() => { localStorage.setItem('l150', 'vu'); document.cookie = 'l150=vu'; });
  premier = { base: env.base, page, browser: env.browser };
  assert.equal(await jour(page), iso(AUTRE_JOUR));
};

test('premier test : laisse un contexte ouvert, un stockage écrit, une horloge d\'un autre jour', laisserDesTraces);

test('second test : même serveur, rien du premier', async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  // L152 : lancé seul (`--test-name-pattern`), il joue d'abord les traces du premier, dans un sous-test qui se termine.
  if (!premier) await t.test('traces du premier test, qui n\'a pas tourné', laisserDesTraces);
  assert.equal(env.base, premier.base, 'serveur relancé');
  assert.equal(premier.page.isClosed(), true, 'contexte du premier test resté ouvert');
  assert.equal(env.browser.contexts().length, 0);
  // Un test arrêté par son délai continue de tourner : il n'ouvre plus rien dans le navigateur des suivants.
  await assert.rejects(premier.browser.newContext(), /test terminé/);
  await assert.rejects(premier.browser.newPage(), /test terminé/);
  // newPage passe par la même préparation que newContext (horloge, reprise des coupures).
  const page = await env.browser.newPage();
  await page.goto(`${env.base}/about/`);
  assert.equal(await page.evaluate(() => `${localStorage.getItem('l150')} ${document.cookie}`), 'null ');
  assert.equal(await jour(page), iso(HORLOGE_PAR_DEFAUT));
  assert.notEqual(iso(HORLOGE_PAR_DEFAUT), iso(AUTRE_JOUR));
});

test('deux tests en même temps : la fin de l\'un ne ferme pas la page de l\'autre', { concurrency: 2, timeout: 60_000 }, async (t) => {
  let finDuCourt;
  const court = new Promise((r) => { finDuCourt = r; });
  await Promise.all([
    t.test('court', async (tc) => {
      tc.after(() => setImmediate(finDuCourt));
      const env = await setupBrowser(tc);
      if (env) await (await env.browser.newPage()).goto(`${env.base}/about/`);
    }),
    t.test('long', async (tl) => {
      const env = await setupBrowser(tl);
      if (!env) return;
      const page = await env.browser.newPage();
      await page.goto(`${env.base}/about/`);
      await court;
      assert.equal(await page.evaluate(() => document.querySelectorAll('h1').length), 1);
    }),
  ]);
});
