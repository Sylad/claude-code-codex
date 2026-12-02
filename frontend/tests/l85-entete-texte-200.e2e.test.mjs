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
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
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
  return mesurer(page);
}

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
