// L16, L150 — pages qui utilisent PageHero et mesure de leur en-tête, partagées par page-hero.e2e.test.mjs
// (petites largeurs) et page-hero-large.e2e.test.mjs (grandes).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupBrowser, contexteEntete, contrasteEntete, LARGEURS_ENTETE, ENTETE_PAGEHERO } from './e2e-dist.mjs';
import { deFront } from './de-front.mjs';

const PAGES = fileURLToPath(new URL('../../src/pages/', import.meta.url));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
export const routes = walk(PAGES)
  // GuideLayout (L9) pose lui-même le PageHero des guides longs : ses pages en font partie.
  .filter((f) => f.endsWith('.astro') && /<(PageHero|GuideLayout)\b/.test(readFileSync(f, 'utf8')))
  .map((f) => `/${relative(PAGES, f).split(sep).join('/').replace(/\.astro$/, '').replace(/index$/, '')}/`.replace('//', '/'))
  // L28 : 404.astro sort en dist/404.html (le fichier que Cloudflare Pages sert aux adresses inconnues).
  .map((r) => (r === '/404/' ? '/404.html' : r));

/** Les six largeurs, en deux moitiés : un fichier de tests chacune (L150). */
export const PETITES = LARGEURS_ENTETE.slice(0, 3);
export const GRANDES = LARGEURS_ENTETE.slice(3);

// L80 — plus de plafond de temps sur l'ensemble : la mesure (1 890 couples de captures) est bornée
// par le processeur, et sous la charge de la porte (autres sessions) elle dépassait les 600 s du test
// entier (L5, reproduit avant L80 : 3 exécutions sur 3 coupées à 600 s, 40 processus occupés).
// Chaque page à chaque largeur est un sous-test avec son propre plafond, qui borne un blocage, pas
// un débit : 9 mesures, ~5 s seules, 38 s au pire sous charge (mesuré), 180 s de plafond.
// Les largeurs tournent en parallèle, chacune répartie sur deux pages (L150), chaque page dans son contexte ;
// mêmes pages, défilements, textes, seuil.
const PAR_LARGEUR = 2;
// L24 : mesure partagée (tests/lib/e2e-dist.mjs), même que Nouveautés et Plan de travail.
async function jugerRoute(tr, page, base, route) {
  const failures = await contrasteEntete(page, { base, route, selectors: ENTETE_PAGEHERO, log: (m) => tr.diagnostic(m) });
  assert.deepEqual(failures, []);
}

const mesurerLargeur = (tw, env, width, sousTest) => deFront(routes,
  (route, { page }) => sousTest(tw, `${route} @${width}px`, { timeout: 180_000 }, (tr) => jugerRoute(tr, page, env.base, route)), {
    n: PAR_LARGEUR,
    ouvrir: async () => { const context = await contexteEntete(env.browser, width); return { context, page: await context.newPage() }; },
    fermer: ({ context }) => context.close(),
  });

// `sousTest(parent, nom, options, corps)` est écrit dans le fichier de tests : node --test rapporte un rouge sous
// le fichier qui APPELLE test(). Appelé d'ici, la porte rejouerait ce module, sans aucun test, donc vert.
export async function mesurerEntetes(t, largeurs, sousTest) {
  const env = await setupBrowser(t);
  if (!env) return;
  await Promise.all(largeurs.map((width) => sousTest(t, `@${width}px`, { concurrency: PAR_LARGEUR }, (tw) => mesurerLargeur(tw, env, width, sousTest))));
}
