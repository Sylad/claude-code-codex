// L124 — /learning et /videos à 320 px, texte à 200 % et espacements de texte de WCAG 1.4.12, sur le site
// CONSTRUIT (`npx astro build` avant ; « skip » sans playwright-core ni Chromium). Constat de la revue UX de L85 :
// le libellé de recherche « (auteur, sujet, » était insécable (`whitespace-nowrap`) et sortait de la
// colonne (14 px à police par défaut 20 px) au lieu de passer à la ligne (WCAG 1.4.10, 1.4.12). /videos a le
// même libellé (LearningCatalog.vue et VideosCatalog.vue) : les deux pages sont mesurées.
//
// Attendu, en français et en anglais, à 320, 390, 600, 840 et 1280 px de large (800 de haut) et à 844 × 390,
// police par défaut 16 et 20 px, texte à 100 et 200 %, avec et sans espacements : aucun défilement horizontal,
// aucun élément de la page hors de la fenêtre, chaque ligne du libellé de recherche dans sa colonne. À 1280 px,
// texte à 100 % sans espacements, le libellé tient sur une ligne (rien ne change au bureau).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageReady } from './lib/e2e-dist.mjs';
import { deFront } from './lib/de-front.mjs';

// Chaque page et l'id du champ de recherche dont on mesure le libellé.
const ROUTES = [
  ['/learning/', 'learning-recherche'], ['/en/learning/', 'learning-recherche'],
  ['/videos/', 'videos-recherche'], ['/en/videos/', 'videos-recherche'],
];
const FENETRES = [[320, 800], [390, 800], [600, 800], [840, 800], [1280, 800], [844, 390]];
const CAS = ROUTES.flatMap(([route, champ]) => FENETRES.flatMap(([width, height]) => [16, 20].flatMap((police) =>
  ['100%', '200%'].flatMap((taille) => [false, true].map((espacements) => ({ route, champ, width, height, police, taille, espacements }))))));

async function ouvrir(env, { route, width, height, police, taille, espacements }) {
  const context = await env.browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  if (police !== 16) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: police, fixed: Math.round(police * 13 / 16) } });
  }
  await page.addInitScript(([taille, espacements]) => {
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = `html{font-size:${taille} !important}`
        + (espacements ? '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}p{margin-bottom:2em !important}' : '');
      document.head.append(s);
    });
  }, [taille, espacements]);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  return { context, page };
}

const mesurer = (page, champ) => page.evaluate((champ) => {
  const ecarts = [];
  const defile = document.documentElement.scrollWidth - innerWidth;
  if (defile > 0) ecarts.push(`défilement horizontal de ${defile} px`);
  const nom = (e) => `${e.tagName.toLowerCase()} « ${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)} »`;
  const dehors = (r) => r.width >= 1 && r.height >= 1 && (r.right > innerWidth + 0.5 || r.left < -0.5);
  [...document.querySelectorAll('main *')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => dehors(r))
    .forEach(([e, r]) => ecarts.push(`${nom(e)} hors de la fenêtre (${Math.round(r.left)} à ${Math.round(r.right)})`));
  const label = document.querySelector(`label[for="${champ}"]`);
  const colonne = label.parentElement.getBoundingClientRect();
  const plage = document.createRange();
  plage.selectNodeContents(label);
  const lignes = [...plage.getClientRects()].filter((r) => r.width > 0);
  const sortie = (r) => Math.max(r.right - colonne.right, colonne.left - r.left);
  lignes.filter((r) => sortie(r) > 0.5).forEach((r) => ecarts.push(`libellé de recherche hors de sa colonne de ${Math.round(sortie(r))} px`));
  return { ecarts, lignes: new Set(lignes.map((r) => Math.round(r.top))).size };
}, champ);

test('L124 — /learning et /videos (fr et en), 320 à 1280 px et 844 × 390, texte 100 et 200 %, espacements 1.4.12 : rien ne déborde', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  await deFront(CAS, async (c) => {
    const { context, page } = await ouvrir(env, c);
    const { ecarts } = await mesurer(page, c.champ);
    await context.close();
    const ou = `${c.route} ${c.width}×${c.height}, police ${c.police} px, texte ${c.taille}${c.espacements ? ', espacements' : ''}`;
    failures.push(...ecarts.map((e) => `${ou} : ${e}`));
  });
  assert.deepEqual(failures, []);
});

test('L124 — à 1280 px, texte à 100 % : le libellé de recherche de /learning et /videos tient sur une ligne (fr et en)', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  for (const [route, champ] of ROUTES) {
    const { context, page } = await ouvrir(env, { route, champ, width: 1280, height: 800, police: 16, taille: '100%', espacements: false });
    const m = await mesurer(page, champ);
    await context.close();
    assert.deepEqual(m.ecarts, [], route);
    assert.equal(m.lignes, 1, route);
  }
});
