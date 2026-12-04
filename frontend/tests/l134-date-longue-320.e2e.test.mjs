// L134 — date longue (DateLongue.astro) à 320 px, texte à 200 % et espacements de texte de WCAG 1.4.12, sur le
// site CONSTRUIT (`npx astro build` avant ; « skip » sans playwright-core ni Chromium). Constat de la revue de
// L124 : à police par défaut 32 px, « novembre » et « décembre » (bloc « Dernière revue » de /learning et
// /videos) étaient plus larges que leur ligne et sortaient de leur boîte : 39 px de défilement horizontal.
//
// Attendu, sur les 4 pages (fr et en), police par défaut 16, 20 et 32 px : aucun défilement horizontal, chaque
// ligne de chaque date dans la fenêtre et dans la boîte « jour mois » ; un mois coupé sur deux lignes l'est à
// une syllabe avec un trait (src/lib/cesure.mjs), jamais au hasard. Aux tailles courantes (texte à 100 %,
// sans espacements), chaque mois tient sur une ligne et n'est pas césuré : l'affichage ne change pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageReady, attendreCesure } from './lib/e2e-dist.mjs';

const ROUTES = ['/learning/', '/en/learning/', '/videos/', '/en/videos/'];
const POLICES = [16, 20, 32];

async function ouvrir(env, { route, width, police, agrandi }) {
  const context = await env.browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  if (police !== 16) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: police, fixed: Math.round(police * 13 / 16) } });
  }
  if (agrandi) {
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style');
        s.textContent = 'html{font-size:200% !important}'
          + '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}p{margin-bottom:2em !important}';
        document.head.append(s);
      });
    });
  }
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  // La césure (src/lib/cesure.mjs) est faite à l'image qui suit la mise en page : mesurer la page césurée.
  await attendreCesure(page);
  return { context, page };
}

// Pour chaque date longue : ses écarts, le nombre de lignes de son mois et s'il porte une césure.
const mesurer = (page) => page.evaluate(() => {
  const ecarts = [];
  const defile = document.documentElement.scrollWidth - innerWidth;
  if (defile > 0) ecarts.push(`défilement horizontal de ${defile} px`);
  const dates = [...document.querySelectorAll('main time')].filter((t) => t.querySelector('.date-jour-mois'));
  if (dates.length === 0) ecarts.push('aucune date longue dans la page');
  const lignesDe = (el) => {
    const plage = document.createRange();
    plage.selectNodeContents(el);
    return [...plage.getClientRects()].filter((r) => r.width > 0);
  };
  const mois = dates.map((t) => {
    const boite = t.querySelector('.date-jour-mois');
    const b = boite.getBoundingClientRect();
    const texte = t.textContent.replace(/\s+/g, ' ').trim();
    for (const r of lignesDe(t)) {
      if (r.right > innerWidth + 0.5 || r.left < -0.5) ecarts.push(`« ${texte} » hors de la fenêtre (${Math.round(r.left)} à ${Math.round(r.right)})`);
    }
    for (const r of lignesDe(boite)) {
      const sortie = Math.max(r.right - b.right, b.left - r.left);
      if (sortie > 0.5) ecarts.push(`« ${texte} » hors de sa boîte de ${Math.round(sortie)} px`);
    }
    if (boite.scrollWidth > boite.clientWidth + 0.5) ecarts.push(`« ${texte} » : boîte débordée de ${boite.scrollWidth - boite.clientWidth} px`);
    const m = boite.querySelector('.date-mois') ?? boite;
    const vu = m.querySelector('[data-cesure-vu]') ?? m;
    const lignes = new Set(lignesDe(vu).map((r) => Math.round(r.top))).size;
    const cesure = Boolean(m.querySelector('[data-cesure]') || m.closest('[data-cesure]'));
    if (lignes > 1 && !cesure) ecarts.push(`« ${texte} » : mois coupé sans trait de césure`);
    return { texte, lignes, cesure };
  });
  return { ecarts, mois };
});

test('L134 — /learning et /videos (fr et en) à 320 px, texte 200 % et espacements 1.4.12, police 16, 20 et 32 px : chaque date tient dans sa boîte', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  for (const route of ROUTES) {
    for (const police of POLICES) {
      const { context, page } = await ouvrir(env, { route, width: 320, police, agrandi: true });
      const { ecarts } = await mesurer(page);
      await context.close();
      failures.push(...ecarts.map((e) => `${route} 320 px, police ${police} px, texte 200 %, espacements : ${e}`));
    }
  }
  assert.deepEqual(failures, []);
});

test('L134 — aux tailles courantes (texte 100 %, police 16, 20 et 32 px, 320 à 1280 px), chaque mois tient sur une ligne, sans césure', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  for (const route of ROUTES) {
    for (const width of [320, 390, 1280]) {
      for (const police of POLICES) {
        const { context, page } = await ouvrir(env, { route, width, police, agrandi: false });
        const { ecarts, mois } = await mesurer(page);
        await context.close();
        const ou = `${route} ${width} px, police ${police} px`;
        failures.push(...ecarts.map((e) => `${ou} : ${e}`));
        mois.filter((m) => m.lignes !== 1 || m.cesure).forEach((m) => failures.push(`${ou} : « ${m.texte} » sur ${m.lignes} ligne(s)${m.cesure ? ', césuré' : ''}`));
      }
    }
  }
  assert.deepEqual(failures, []);
});
