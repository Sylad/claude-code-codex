// L130 (porte rouge du 03-12) — sur cette machine, `net::ERR_NETWORK_CHANGED` coupe parfois une requête de la
// page (la feuille de style) sans faire échouer `page.goto` : l106 mesurait alors une page sans CSS. La reprise
// de `tests/lib/e2e-dist.mjs` (`reprendreGoto`) relance la navigation quand une de ses requêtes est coupée.
// La coupure est simulée par `route.abort('failed')` (net::ERR_FAILED), passée comme motif de coupure ; une
// autre erreur (`connectionrefused`) ne doit rien relancer. Lit le site CONSTRUIT (`npx astro build` avant).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, reprendreGoto } from './lib/e2e-dist.mjs';

const COUPURE = /net::ERR_FAILED/;
const CSS = '**/_astro/*.css';

// Page dont la feuille de style échoue (`erreur`) pour les `n` premières requêtes, puis passe.
async function pageCoupee(env, { erreur, n }) {
  const context = await env.browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = reprendreGoto(await context.newPage(), COUPURE);
  let requetes = 0;
  await page.route(CSS, (route) => (requetes++ < n ? route.abort(erreur) : route.continue()));
  return { context, page, requetes: () => requetes };
}

// La feuille du site est-elle appliquée ? (marge du <body> remise à 0, police Inter déclarée)
const stylee = (page) => page.evaluate(() => getComputedStyle(document.body).marginTop === '0px'
  && [...document.fonts].some((f) => f.family.replaceAll('"', '') === 'Inter'));

test('L130 — une feuille de style coupée relance la navigation : la page est mesurée avec sa CSS', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page, requetes } = await pageCoupee(env, { erreur: 'failed', n: 1 });
  await page.goto(`${env.base}/theory/`);
  assert.equal(requetes(), 2, 'la feuille aurait dû être redemandée une fois');
  assert.equal(await stylee(page), true, 'page restée sans sa CSS');
  await context.close();
});

// L131 (relecture Codex r2 de L130) : après trois essais, une feuille de style toujours coupée faisait rendre la
// page sans CSS, mesurée comme si de rien n'était ; `goto` échoue désormais en nommant la feuille.
test('L131 — feuille de style coupée aux trois essais : la navigation échoue au lieu de rendre une page sans CSS', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page, requetes } = await pageCoupee(env, { erreur: 'failed', n: Infinity });
  await assert.rejects(page.goto(`${env.base}/theory/`), /feuille de style coupée après 3 essais.*\.css/s);
  assert.equal(requetes(), 3);
  await context.close();
});

// Une autre requête coupée aux trois essais (script) ne fait pas échouer la navigation : défaut laissé visible.
test('L131 — script coupé aux trois essais : trois essais, puis la page reste telle quelle', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = reprendreGoto(await context.newPage(), COUPURE);
  const scripts = new Set();
  let requetes = 0;
  await page.route('**/_astro/*.js', (route) => { requetes++; scripts.add(route.request().url()); return route.abort('failed'); });
  const reponse = await page.goto(`${env.base}/theory/`);
  assert.equal(reponse.status(), 200);
  assert.ok(scripts.size > 0, 'aucun script demandé : le test ne prouve rien');
  assert.ok(requetes >= 3 && requetes <= 3 * scripts.size, `${requetes} requêtes pour ${scripts.size} scripts`);
  assert.equal(await stylee(page), true);
  await context.close();
});

test('L130 — une autre erreur de requête ne relance rien', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page, requetes } = await pageCoupee(env, { erreur: 'connectionrefused', n: 1 });
  await page.goto(`${env.base}/theory/`);
  assert.equal(requetes(), 1);
  assert.equal(await stylee(page), false);
  await context.close();
});

test('L130 — navigation coupée : relancée ; navigation en échec pour une autre raison : l\'erreur remonte', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext();
  const page = reprendreGoto(await context.newPage(), COUPURE);
  let n = 0;
  await page.route('**/theory/', (route) => (n++ < 1 ? route.abort('failed') : route.continue()));
  const reponse = await page.goto(`${env.base}/theory/`);
  assert.equal(reponse.status(), 200);
  assert.equal(n, 2);
  await page.route('**/about/', (route) => route.abort('connectionrefused'));
  await assert.rejects(page.goto(`${env.base}/about/`), /ERR_CONNECTION_REFUSED/);
  await context.close();
});
