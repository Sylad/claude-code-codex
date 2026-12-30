// L89, 2e passe (revue UX M1 du 2026-12-03, absorbe L129) — depuis la francisation de L89, « llm », « evals » et
// « patterns » rendaient 0 source sur /learning (2 à 3 avant). Mesuré sur le site CONSTRUIT (`npx astro build`
// avant ; « skip » sans playwright-core/Chromium), à 1440 et 390 px, en tapant dans le champ de recherche :
// - les anciens termes anglais retrouvent au moins 2 sources chacun, par des alias invisibles ;
// - ces alias ne s'affichent nulle part (ni carte, ni étiquette) ;
// - la recherche ignore les accents dans les deux sens (« evaluation » ⇔ « évaluation ») ;
// - un mot qui n'est dans aucune fiche ne trouve toujours rien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageStable } from './lib/e2e-dist.mjs';

const ANCIENS_TERMES = ['llm', 'evals', 'patterns', 'tooling'];
const peu = (n) => !Number.isInteger(n) || n < 2; // NaN (statut illisible) compte comme un échec

// Tape `q` dans le champ et relève le statut (« n / 13 sources ») et les cartes affichées.
async function chercher(page, q, at, failures) {
  await page.getByRole('searchbox', { name: /rechercher une source/i }).fill(q);
  await page.waitForFunction((v) => document.querySelector('#learning-recherche')?.value === v, q);
  const s = (await page.getByRole('status').filter({ hasText: /sources/ }).textContent()).trim();
  const n = Number(s.match(/^(\d+) \/ \d+ sources$/)?.[1]);
  const cartes = page.locator('[data-catalogue-sources] > li');
  const noms = (await cartes.locator('h3').allTextContents()).map((x) => x.trim());
  if (n !== noms.length) failures.push(`${at} « ${q} » : statut ${s} mais ${noms.length} cartes`);
  return { n, noms, texte: await cartes.allInnerTexts() };
}

// Anciens termes : au moins 2 sources, et le terme n'est écrit sur aucune carte trouvée (alias invisibles).
async function anciensTermes(page, at, failures) {
  for (const q of ANCIENS_TERMES) {
    const r = await chercher(page, q, at, failures);
    if (peu(r.n)) failures.push(`${at} « ${q} » : ${r.n} source(s), au moins 2 attendues`);
    const visibles = r.texte.filter((x) => new RegExp(`\\b${q}\\b`, 'i').test(x));
    if (visibles.length) failures.push(`${at} « ${q} » affiché sur ${visibles.length} carte(s)`);
  }
}

// Accents et casse ignorés dans les deux sens ; un mot absent ne trouve rien ; vide = tout.
async function accents(page, at, failures) {
  const sans = await chercher(page, 'evaluation', at, failures);
  const avec = await chercher(page, 'évaluation', at, failures);
  const maj = await chercher(page, 'EVALUATION', at, failures);
  if (peu(sans.n)) failures.push(`${at} « evaluation » : ${sans.n} source(s)`);
  if (sans.texte.some((x) => !/évaluation/i.test(x))) failures.push(`${at} « evaluation » : carte sans « évaluation »`);
  if (sans.noms.join('|') !== avec.noms.join('|')) failures.push(`${at} evaluation ≠ évaluation : ${sans.noms} / ${avec.noms}`);
  if (sans.noms.join('|') !== maj.noms.join('|')) failures.push(`${at} evaluation ≠ EVALUATION`);
  // Sens inverse : un mot écrit sans accent dans la fiche (« Transformer ») se trouve tapé avec un accent.
  const inverse = await chercher(page, 'trânsformer', at, failures);
  if (inverse.n !== 1) failures.push(`${at} « trânsformer » : ${inverse.n} source(s), 1 attendue`);
  const rien = await chercher(page, 'zzzz', at, failures);
  if (rien.n !== 0) failures.push(`${at} « zzzz » : ${rien.n} source(s)`);
  const tout = await chercher(page, '', at, failures);
  if (tout.n !== 13) failures.push(`${at} recherche vide : ${tout.n} source(s)`);
}

test('L89 — la recherche de /learning retrouve les anciens termes anglais et ignore les accents', { timeout: 180_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  for (const width of [1440, 390]) {
    const context = await env.browser.newContext({ viewport: { width, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${env.base}/learning/`, { waitUntil: 'load' });
    await pageStable(page);
    await anciensTermes(page, `@${width}px`, failures);
    await accents(page, `@${width}px`, failures);
    await context.close();
  }
  assert.deepEqual(failures, []);
});
