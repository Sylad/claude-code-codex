// L130 (porte rouge du 03-12) — sur cette machine, `net::ERR_NETWORK_CHANGED` coupe parfois une requête de la
// page (la feuille de style) sans faire échouer `page.goto` : l106 mesurait alors une page sans CSS. La reprise
// de `tests/lib/e2e-dist.mjs` (`reprendreGoto`) relance la navigation quand une de ses requêtes est coupée.
// La coupure est simulée par `route.abort('failed')` (net::ERR_FAILED), passée comme motif de coupure ; une
// autre erreur (`connectionrefused`) ne doit rien relancer. Lit le site CONSTRUIT (`npx astro build` avant).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageStable, reprendreGoto } from './lib/e2e-dist.mjs';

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

// L150 — le schéma se charge APRÈS `load` (îlot client:visible, puis import de mermaid) : coupé là, `goto` a déjà
// rendu la main. Vécu à la porte de L150 : l7-t1 attendait 20 s un schéma resté en erreur. `pageStable` relance.
async function atelierCoupe(t, erreur, n) {
  const env = await setupBrowser(t);
  if (!env) return null;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = reprendreGoto(await context.newPage(), COUPURE);
  let requetes = 0;
  await page.route(/\/_astro\/mermaid\.core\./, (route) => (requetes++ < n ? route.abort(erreur) : route.continue()));
  await page.goto(`${env.base}/atelier-ia/`, { waitUntil: 'load' });
  await pageStable(page, { geste: (p) => p.locator('figure:has([data-mermaid-inline])').first().scrollIntoViewIfNeeded() });
  return { page, requetes: () => requetes };
}

test('L150 — morceau de script coupé après le chargement : pageStable relance la page, le schéma est dessiné', { timeout: 120_000 }, async (t) => {
  const r = await atelierCoupe(t, 'failed', 1);
  if (!r) return;
  await r.page.waitForSelector('[data-mermaid-inline] svg', { timeout: 20_000 });
  assert.equal(r.requetes(), 2);
});

test('L150 — morceau de script en échec pour une autre raison : rien n\'est relancé, l\'erreur reste visible', { timeout: 120_000 }, async (t) => {
  const r = await atelierCoupe(t, 'connectionrefused', Infinity);
  if (!r) return;
  assert.equal(r.requetes(), 1);
  assert.equal(await r.page.locator('figure [role=alert]').count(), 1);
});

test('L150 — morceau de script coupé à chaque essai : trois essais, puis la page reste telle quelle', { timeout: 120_000 }, async (t) => {
  const r = await atelierCoupe(t, 'failed', Infinity);
  if (!r) return;
  assert.equal(r.requetes(), 3);
  assert.equal(await r.page.locator('figure [role=alert]').count(), 1);
});

// Relecture de L150 : les essais de `goto` et les relances de `pageStable` se comptent ensemble, et un geste
// commencé avant une relance finit avant que le suivant ne parte.
test('L150 — police coupée à chaque essai : trois chargements en tout, goto et pageStable compris', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const page = reprendreGoto(await env.browser.newPage(), COUPURE);
  let chargements = 0;
  page.on('request', (r) => { if (r.isNavigationRequest()) chargements++; });
  await page.route(/\.woff2(\?|$)/, (route) => route.abort('failed'));
  await page.goto(`${env.base}/theory/`, { waitUntil: 'load' });
  await pageStable(page);
  assert.equal(chargements, 3);
});

for (const [cas, interrompu] of [['geste qui dure au-delà de la relance', false], ['geste interrompu par la relance', true]]) {
  test(`L150 — page relancée pendant un geste : jamais deux gestes à la fois (${cas})`, { timeout: 120_000 }, async (t) => {
    const env = await setupBrowser(t);
    if (!env) return;
    const page = reprendreGoto(await env.browser.newPage(), COUPURE);
    let coupures = 0;
    await page.route(/\/_astro\/mermaid\.core\./, (route) => (coupures++ < 1 ? route.abort('failed') : route.continue()));
    await page.goto(`${env.base}/cloudflare-pour-les-nuls/`, { waitUntil: 'load' });
    const suite = [];
    let second; // le second geste a commencé
    const secondCommence = new Promise((r) => { second = r; });
    const tous = () => [...document.querySelectorAll('[data-mermaid-inline]')].every((c) => c.querySelector('svg'));
    await pageStable(page, {
      geste: async (p) => {
        suite.push('début');
        const premier = suite.length === 1;
        if (!premier) second();
        try {
          for (const f of await p.locator('figure:has([data-mermaid-inline])').all()) await f.scrollIntoViewIfNeeded();
          // La relance détruit la page où ce geste attend : il finit par une erreur, comme un défilement coupé en route.
          if (premier && interrompu) await p.evaluate(() => new Promise(() => {}));
          // Il dure 3 s après la relance : un second geste qui ne l'attendrait pas partirait pendant ce temps.
          if (premier && !interrompu) {
            await p.waitForEvent('load');
            await Promise.race([secondCommence, new Promise((r) => setTimeout(r, 3000))]);
          }
        } finally {
          suite.push('fin'); // fini, réussi ou non : pageStable n'attend rien de plus
        }
      },
      attendre: (p) => p.waitForFunction(tous, null, { timeout: 20_000 }),
    });
    assert.deepEqual(suite, ['début', 'fin', 'début', 'fin']);
    assert.equal(await page.evaluate(tous), true, 'schéma non dessiné après la relance');
  });
}
