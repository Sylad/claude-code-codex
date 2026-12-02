// L85 — en-tête avec le texte agrandi par la page (html { font-size: 200% }, WCAG 1.4.4), sur le site
// CONSTRUIT (`npx astro build` avant ; « skip » sans playwright-core ni Chromium). Revue UX de L82 : à
// 1440 px, texte à 200 %, « Guides », « Ressources » et « Nouveautés » sortaient du cadre de la barre et
// n'étaient plus atteignables — les requêtes média `lg:` (64em) ne suivent pas la taille du texte de la
// page, seulement la police par défaut du navigateur.
//
// Attendu, à 320, 390, 600, 840, 1024, 1280, 1440 et 1920 px, texte à 100, 125, 150 et 200 %, en français et en
// anglais : chaque entrée de la barre (liens, boutons Guides et Ressources, contrôle de langue) ou, si la
// barre a cédé la place au menu, le bouton du menu puis chaque lien du menu ouvert, est entièrement dans
// la fenêtre, sans débordement de la barre ni de la page, et répond au clic à son centre (rien ne le
// recouvre). Les libellés de la barre (Guides, Ressources, Nouveautés) restent tous joignables.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageReady } from './lib/e2e-dist.mjs';
import { libelles } from '../src/lib/libelles-site.mjs';

const LARGEURS = [320, 390, 600, 840, 1024, 1280, 1440, 1920];
const TAILLES = ['100%', '125%', '150%', '200%'];
const PAGES = [{ route: '/about/', langue: 'fr' }, { route: '/en/about/', langue: 'en' }];

function zoomTexte(taille) {
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = `html{font-size:${taille} !important}`;
    document.head.append(s);
  });
}

/** Libellés que l'en-tête doit rendre joignables, barre ou menu : entrées de la barre et liens des groupes. */
function attendus(langue) {
  const L = libelles(langue);
  return L.barre.flatMap((l) => ('children' in l ? [l.label, ...l.children.map((c) => c.label)] : [l.label]));
}

/** Boîtes des contrôles visibles de l'en-tête : dans la fenêtre, non recouverts, barre et page sans débordement. */
const mesurer = (page) => page.evaluate(() => {
  const nav = document.querySelector('header nav');
  const ul = nav.querySelector(':scope > ul');
  const bar = getComputedStyle(ul).display !== 'none';
  const menu = document.getElementById('mobile-menu');
  const cibles = bar
    ? [...ul.querySelectorAll(':scope > li > a, :scope > li > button')]
    : [nav.querySelector('button[aria-controls="mobile-menu"]'), ...(menu ? menu.querySelectorAll('a') : [])];
  const nomDe = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('.news-badge, .sr-only').forEach((x) => x.remove());
    return c.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label');
  };
  const defautDe = (el, nom) => {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return `« ${nom} » invisible`;
    if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) {
      return `« ${nom} » hors de la fenêtre (${[r.left, r.top, r.right, r.bottom].map(Math.round).join(', ')})`;
    }
    const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return dessus && el.contains(dessus) ? null : `« ${nom} » recouvert au clic`;
  };
  const libelles = cibles.map(nomDe);
  const defauts = cibles.map((el, i) => defautDe(el, libelles[i])).filter(Boolean);
  // Menu du téléphone : les groupes (Guides, Ressources) y sont des intitulés dépliés au-dessus de leurs liens.
  const intitules = menu ? [...menu.querySelectorAll(':scope > ul > li > div')].filter((d) => d.getBoundingClientRect().width > 0) : [];
  return {
    mode: bar ? 'barre' : 'menu',
    libelles: [...libelles, ...intitules.map((d) => d.textContent.trim())],
    defauts,
    page: document.documentElement.scrollWidth - innerWidth,
    nav: nav.scrollWidth - nav.clientWidth,
  };
});

async function ouvrirPage(env, { route, width, taille }) {
  const context = await env.browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  await page.route(/\.woff2(\?|$)/, (r) => r.abort());
  await page.addInitScript(zoomTexte, taille);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  return { context, page };
}

/** Menu du téléphone ouvert, transition d'ouverture finie, puis mesuré. */
async function mesurerMenuOuvert(page) {
  await page.click('button[aria-controls="mobile-menu"]');
  await page.waitForSelector('#mobile-menu a');
  await page.waitForFunction(() => document.getElementById('mobile-menu').getAnimations().length === 0);
  const m = await mesurer(page);
  return { ...m, defauts: [...m.defauts, ...(await alignementMenu(page))] };
}

// L123 — revue UX de L85 (02-12) : à 1440 px, le menu ouvert collait ses liens au bord gauche de la fenêtre
// (20 px) quand le logo, centré avec la barre (72rem), est à 176 px. Attendu, à toute largeur : le bord gauche
// de chaque lien du menu (et de chaque intitulé de groupe) est celui du logo (±1 px), comme sur téléphone.
const alignementMenu = (page) => page.evaluate(() => {
  const logo = document.querySelector('header nav > a').getBoundingClientRect().left;
  const items = [...document.querySelectorAll('#mobile-menu a, #mobile-menu ul > li > div')];
  return items
    .map((el) => ({ nom: el.textContent.trim().replace(/\s+/g, ' '), gauche: el.getBoundingClientRect().left }))
    .filter(({ gauche }) => Math.abs(gauche - logo) > 1)
    .map(({ nom, gauche }) => `« ${nom} » du menu à ${Math.round(gauche)} px, le logo à ${Math.round(logo)} px`);
});

/** Barre : chaque groupe s'ouvre et ses liens tiennent dans la fenêtre. */
async function mesurerPanneaux(page) {
  const libelles = [];
  const defauts = [];
  for (const id of ['guides', 'ressources']) {
    const ouvert = await page.click(`[data-dropdown="${id}"] > button`, { timeout: 2000 }).then(() => true, () => false);
    if (!ouvert) {
      defauts.push(`bouton du groupe ${id} impossible à cliquer`);
      continue;
    }
    const liens = await page.$$eval(`#panneau-${id} a`, (as) => as.map((a) => {
      const b = a.getBoundingClientRect();
      return { nom: a.textContent.trim(), dedans: b.left >= -0.5 && b.right <= innerWidth + 0.5 && b.width > 0 };
    }));
    libelles.push(...liens.map((l) => l.nom));
    defauts.push(...liens.filter((l) => !l.dedans).map((l) => `« ${l.nom} » (panneau ${id}) hors de la fenêtre`));
    await page.keyboard.press('Escape');
  }
  return { libelles, defauts };
}

/** Écarts d'une page à une largeur et une taille de texte : barre ou menu, tout joignable. */
async function ecartsEntete(env, cas, voulus) {
  const { context, page } = await ouvrirPage(env, cas);
  const ferme = await mesurer(page);
  const suite = ferme.mode === 'menu' ? await mesurerMenuOuvert(page) : await mesurerPanneaux(page);
  await context.close();
  const vus = new Set([...ferme.libelles, ...suite.libelles]);
  const ecarts = [
    ...(ferme.page > 0 ? [`la page déborde de ${ferme.page} px`] : []),
    ...(ferme.nav > 0 ? [`la barre déborde de ${ferme.nav} px`] : []),
    ...ferme.defauts,
    ...suite.defauts,
    ...voulus.filter((l) => !vus.has(l)).map((l) => `« ${l} » introuvable dans la barre ou le menu`),
  ];
  return { mode: ferme.mode, ecarts };
}

test('L85 — en-tête au texte agrandi (100 à 200 %), 320 à 1920 px, fr et en : chaque lien de la barre ou du menu est entier dans la fenêtre et cliquable', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  const modes = [];
  const cas = PAGES.flatMap((p) => LARGEURS.flatMap((width) => TAILLES.map((taille) => ({ ...p, width, taille }))));
  for (const c of cas) {
    const ou = `${c.route} ${c.width} px texte ${c.taille}`;
    const { mode, ecarts } = await ecartsEntete(env, c, attendus(c.langue));
    modes.push(`${ou} : ${mode}`);
    failures.push(...ecarts.map((e) => `${ou} : ${e}`));
  }
  t.diagnostic(modes.join('\n'));
  assert.deepEqual(failures, []);
});

test('L85 — à 1440 px, texte à 100 % : la barre du bureau reste affichée ; texte à 200 % : le menu prend le relais', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  for (const [taille, attendu] of [['100%', 'barre'], ['200%', 'menu']]) {
    const { context, page } = await ouvrirPage(env, { route: '/about/', width: 1440, taille });
    const m = await mesurer(page);
    await context.close();
    assert.equal(m.mode, attendu, `1440 px texte ${taille}`);
  }
});

// L123 (m3) — WCAG 2.4.11 : menu ouvert, Tab après son dernier lien envoyait le focus dans la page, SOUS le
// menu ouvert (le lien focalisé, recouvert, ne se voyait plus). Attendu : à chaque Tab depuis le bouton du
// menu, l'élément qui a le focus est dans la fenêtre et rien ne le recouvre à son centre, jusqu'au premier
// élément de la page après l'en-tête.
/** Après un Tab : fondu de fermeture du menu (150 ms) fini et menu retiré par Vue, l'état que voit le visiteur. */
async function apresTab(page) {
  await page.keyboard.press('Tab');
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** Élément qui a le focus : nom, hors de l'en-tête ?, dans la fenêtre ?, libre à son centre ? (null : aucun). */
const focusVu = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect();
  const nom = (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return {
    nom,
    horsEntete: !el.closest('header'),
    dedans: r.width > 0 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5,
    libre: !!dessus && (el.contains(dessus) || dessus.contains(el)),
  };
});

const defautDuFocus = (f) => {
  if (!f.dedans) return `focus sur « ${f.nom} » hors de la fenêtre`;
  if (!f.libre) return `focus sur « ${f.nom} », recouvert${f.horsEntete ? ' (sous le menu ouvert)' : ''}`;
  return null;
};

/** Menu ouvert, Tab depuis le bouton du menu jusqu'au premier élément de la page : défauts du focus. */
async function parcoursDuFocus(env, cas) {
  const { context, page } = await ouvrirPage(env, cas);
  await page.click('button[aria-controls="mobile-menu"]');
  await page.waitForSelector('#mobile-menu a');
  const defauts = [];
  let sorti = false;
  for (let i = 0; i < 40 && !sorti; i++) {
    await apresTab(page);
    const f = await focusVu(page);
    if (!f) continue;
    defauts.push(defautDuFocus(f));
    sorti = f.horsEntete;
  }
  await context.close();
  if (!sorti) defauts.push('le focus n\'a jamais quitté l\'en-tête en 40 Tab');
  return defauts.filter(Boolean);
}

test('L123 (m3) — menu ouvert : le focus clavier ne passe jamais sous le menu (390 px texte 100 %, 1440 px texte 200 %, fr et en)', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  const cas = PAGES.flatMap((p) => [[390, '100%'], [1440, '200%']].map(([width, taille]) => ({ ...p, width, taille })));
  for (const c of cas) {
    const defauts = await parcoursDuFocus(env, c);
    failures.push(...defauts.map((d) => `${c.route} ${c.width} px texte ${c.taille} : ${d}`));
  }
  assert.deepEqual(failures, []);
});

// L123 (m4) — WCAG 1.4.4 : l'icône du bouton du menu restait à 20 px quand le texte de la page passait à
// 200 % (bouton de 88 px, icône de 20 px). Attendu : l'icône (☰ puis ✕) mesure 1,25rem — 20 px à 100 %,
// 40 px à 200 % ; de même l'icône du logo et celle de la langue dans le menu (1rem : 16 puis 32 px).
test('L123 (m4) — l\'icône du bouton du menu suit le texte agrandi (20 px à 100 %, 40 px à 200 %)', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const vus = [];
  const voulus = [];
  for (const [width, taille, attendu] of [[390, '100%', 20], [390, '200%', 40], [1440, '200%', 40]]) {
    const { context, page } = await ouvrirPage(env, { route: '/about/', width, taille });
    const icone = (sel) => page.$eval(sel, (s) => Math.round(s.getBoundingClientRect().width));
    const ferme = await icone('button[aria-controls="mobile-menu"] svg');
    const logo = await icone('header nav > a svg');
    await page.click('button[aria-controls="mobile-menu"]');
    const ouvert = await icone('button[aria-controls="mobile-menu"] svg');
    const langue = await icone('#mobile-menu [data-selecteur-langue] svg');
    await context.close();
    vus.push(`${width} px texte ${taille} : ☰ ${ferme} px, ✕ ${ouvert} px, logo ${logo} px, langue ${langue} px`);
    voulus.push(`${width} px texte ${taille} : ☰ ${attendu} px, ✕ ${attendu} px, logo ${attendu * 0.8} px, langue ${attendu * 0.8} px`);
  }
  assert.deepEqual(vus, voulus);
});
