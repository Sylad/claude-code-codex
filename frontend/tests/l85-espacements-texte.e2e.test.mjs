// L85/t1 — en-tête avec les espacements de texte élargis de WCAG 1.4.12 (interligne 1,5, espacement des
// lettres 0,12 em, des mots 0,16 em), sur le site CONSTRUIT (`npx astro build` avant ; « skip » sans
// playwright-core ni Chromium). Critères tirés de la revue UX de L85 (constat B1) et de la fiche du lot,
// pas du code : de 1024 à 1112 px, la barre débordait de la fenêtre (76 px en français, 95 px en anglais à
// 1024 px) — « Nouveautés » coupé, contrôle de langue hors champ, sans défilement pour les faire venir.
//
// Attendu, à 1024, 1080 et 1112 px (et 1120, 1440 en garde), en français et en anglais, espacements
// appliqués : chaque contrôle de l'en-tête — entrées de la barre, ou bouton du menu puis chaque lien du menu
// ouvert — est entier dans la fenêtre, son texte n'est pas coupé (pas de rognage dans sa boîte), il répond
// au clic à son centre, et tous les libellés de la barre restent joignables. Sans espacements, la barre du
// bureau reste affichée à 1024 px (pas de menu par excès de prudence).
// Mineurs de la même revue : avec prefers-reduced-motion, le menu s'ouvre sans transition (m1) ; le bouton
// du menu a le curseur main (m2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupBrowser, pageReady } from './lib/e2e-dist.mjs';
import { libelles } from '../src/lib/libelles-site.mjs';

const LARGEURS = [1024, 1080, 1112, 1120, 1440];
const PAGES = [{ route: '/', langue: 'fr' }, { route: '/en/', langue: 'en' }];

function espacements() {
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '*{line-height:1.5 !important;letter-spacing:0.12em !important;word-spacing:0.16em !important}'
      + 'p{margin-bottom:2em !important}';
    document.head.append(s);
  });
}

function attendus(langue) {
  const L = libelles(langue);
  return L.barre.flatMap((l) => ('children' in l ? [l.label, ...l.children.map((c) => c.label)] : [l.label]));
}

/** Contrôles visibles de l'en-tête : entiers dans la fenêtre, texte non rogné, cliquables au centre. */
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
  const horsFenetre = (r) => r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5;
  // Texte rogné par un ancêtre qui masque (barre ou en-tête qui coupe) : la boîte sort de la sienne.
  const rogne = (el, r) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const b = a.getBoundingClientRect();
      const masque = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
      if (masque && (r.left < b.left - 0.5 || r.right > b.right + 0.5)) return true;
    }
    return false;
  };
  const defautDe = (el, nom) => {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return `« ${nom} » invisible`;
    if (horsFenetre(r)) return `« ${nom} » hors de la fenêtre (${[r.left, r.top, r.right, r.bottom].map(Math.round).join(', ')})`;
    if (el.scrollWidth > el.clientWidth + 1) return `« ${nom} » coupé (${el.scrollWidth} px de texte pour ${el.clientWidth})`;
    if (rogne(el, r)) return `« ${nom} » rogné par son conteneur`;
    const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return dessus && el.contains(dessus) ? null : `« ${nom} » recouvert au clic`;
  };
  const libelles = cibles.map(nomDe);
  const defauts = cibles.map((el, i) => defautDe(el, libelles[i])).filter(Boolean);
  const intitules = menu ? [...menu.querySelectorAll(':scope > ul > li > div')].filter((d) => d.getBoundingClientRect().width > 0) : [];
  return {
    mode: bar ? 'barre' : 'menu',
    libelles: [...libelles, ...intitules.map((d) => d.textContent.trim())],
    defauts,
    page: document.documentElement.scrollWidth - innerWidth,
    nav: nav.scrollWidth - nav.clientWidth,
  };
});

/** Page construite à la largeur `width`. `policesWeb` : Inter chargée et attendue, comme la configuration
 *  « polices web » de tests/lib/mesure-barre.mjs (sinon polices web bloquées, repli système). */
async function ouvrir(env, { route, width, avecEspacements = true, reducedMotion = 'no-preference', policesWeb = false }) {
  const context = await env.browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  const page = await context.newPage();
  if (!policesWeb) await page.route(/\.woff2(\?|$)/, (r) => r.abort());
  if (avecEspacements) await page.addInitScript(espacements);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  if (policesWeb) {
    // Même attente que openPage (mesure-barre.mjs) : fonts.ready seul peut se résoudre avant la demande d'Inter.
    const inter = await page.evaluate(async () => {
      await Promise.all(['400 1em Inter', '600 1em Inter'].map((f) => document.fonts.load(f).catch(() => [])));
      await document.fonts.ready;
      return [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded');
    });
    if (!inter) {
      await context.close();
      throw new Error(`${route} ${width} px : Inter non chargée — la mesure se ferait en police de repli`);
    }
  }
  await pageReady(page);
  return { context, page };
}

async function ecarts(env, c) {
  const { context, page } = await ouvrir(env, c);
  const ferme = await mesurer(page);
  const vus = new Set(ferme.libelles);
  const defauts = [...ferme.defauts];
  if (ferme.mode === 'menu') {
    await page.click('button[aria-controls="mobile-menu"]');
    await page.waitForSelector('#mobile-menu a');
    await page.waitForFunction(() => document.getElementById('mobile-menu').getAnimations().length === 0);
    const ouvert = await mesurer(page);
    ouvert.libelles.forEach((l) => vus.add(l));
    defauts.push(...ouvert.defauts);
  } else {
    for (const id of ['guides', 'ressources']) {
      await page.click(`[data-dropdown="${id}"] > button`, { timeout: 2000 });
      const liens = await page.$$eval(`#panneau-${id} a`, (as) => as.map((a) => {
        const b = a.getBoundingClientRect();
        return { nom: a.textContent.trim(), dedans: b.left >= -0.5 && b.right <= innerWidth + 0.5 && b.width > 0 };
      }));
      liens.forEach((l) => vus.add(l.nom));
      defauts.push(...liens.filter((l) => !l.dedans).map((l) => `« ${l.nom} » (panneau ${id}) hors de la fenêtre`));
      await page.keyboard.press('Escape');
    }
  }
  await context.close();
  return {
    mode: ferme.mode,
    ecarts: [
      ...(ferme.page > 0 ? [`la page déborde de ${ferme.page} px`] : []),
      ...(ferme.nav > 0 ? [`la barre déborde de ${ferme.nav} px`] : []),
      ...defauts,
      ...attendus(c.langue).filter((l) => !vus.has(l)).map((l) => `« ${l} » introuvable dans la barre ou le menu`),
    ],
  };
}

test('L85/t1 — espacements de texte WCAG 1.4.12, 1024 à 1440 px, fr et en : aucun contrôle de l\'en-tête coupé ni hors champ', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  const modes = [];
  for (const p of PAGES) {
    for (const width of LARGEURS) {
      const ou = `${p.route} ${width} px, espacements 1.4.12`;
      const { mode, ecarts: e } = await ecarts(env, { ...p, width });
      modes.push(`${ou} : ${mode}`);
      failures.push(...e.map((x) => `${ou} : ${x}`));
    }
  }
  t.diagnostic(modes.join('\n'));
  assert.deepEqual(failures, []);
});

test('L85/t1 — sans espacements élargis, la barre du bureau reste affichée dès 1024 px (fr et en)', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  for (const p of PAGES) {
    const { context, page } = await ouvrir(env, { ...p, width: 1024, avecEspacements: false });
    const m = await mesurer(page);
    await context.close();
    assert.equal(m.mode, 'barre', `${p.route} 1024 px`);
    assert.deepEqual(m.defauts, [], `${p.route} 1024 px`);
  }
});

test('L85/t1 — bouton du menu : curseur main ; avec prefers-reduced-motion, le menu s\'ouvre sans transition', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page } = await ouvrir(env, { route: '/', width: 390, avecEspacements: false, reducedMotion: 'reduce' });
  const bouton = page.locator('button[aria-controls="mobile-menu"]');
  assert.equal(await bouton.evaluate((b) => getComputedStyle(b).cursor), 'pointer');
  await bouton.click();
  const menu = await page.waitForSelector('#mobile-menu');
  const etat = await menu.evaluate((m) => {
    const cs = getComputedStyle(m);
    return { duree: cs.transitionDuration, transform: cs.transform, opacite: cs.opacity, animations: m.getAnimations().length };
  });
  await context.close();
  assert.deepEqual(etat, { duree: '0s', transform: 'none', opacite: '1', animations: 0 });
});

// ── L123 — suite de la revue UX de L85 (02-12) ─────────────────────────────────────────────────────────────
// m6 : avec les espacements, le choix barre/menu n'était pas monotone avec la largeur (menu sous 1116 px,
// barre jusqu'à 1279, menu au-delà : au passage de 80rem, les entrées prennent plus de retrait et l'icône de
// langue, la barre ne tenait plus). Attendu : une fois la barre affichée à une largeur, elle l'est à toute
// largeur plus grande.
// Revue de code L123 (F1) : polices web bloquées, la barre avec espacements ne tient à AUCUNE largeur (tenue
// serrée 882 px pour 874 de place) : le test voyait « menu » partout et ne comparait rien. m5 et m6 chargent
// donc Inter (`policesWeb`), et m6 exige au moins une largeur en barre par langue.
const SUITE = [1024, 1080, 1112, 1116, 1120, 1160, 1200, 1240, 1279, 1280, 1281, 1320, 1366, 1440, 1600, 1920];

async function modeA(env, c) {
  const { context, page } = await ouvrir(env, c);
  const m = await mesurer(page);
  await context.close();
  return m.mode;
}

test('L123 (m6) — espacements 1.4.12 : le choix barre/menu est monotone avec la largeur, de 1024 à 1920 px (fr et en)', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const failures = [];
  for (const p of PAGES) {
    const suite = [];
    for (const width of SUITE) suite.push([width, await modeA(env, { ...p, width, policesWeb: true })]);
    t.diagnostic(`${p.route} : ${suite.map((x) => x.join(' ')).join(', ')}`);
    failures.push(...ecartsMonotonie(p.route, suite));
  }
  assert.deepEqual(failures, []);
});

/** Écarts d'une suite [largeur, mode] croissante : menu après une barre, ou aucune barre (test vide). */
export function ecartsMonotonie(route, suite) {
  const premiereBarre = suite.findIndex(([, m]) => m === 'barre');
  if (premiereBarre < 0) return [`${route} : menu à toutes les largeurs (${suite[0][0]} à ${suite.at(-1)[0]} px), rien à comparer`];
  return suite.slice(premiereBarre).filter(([, m]) => m !== 'barre')
    .map(([w, m]) => `${route} : barre à ${suite[premiereBarre][0]} px mais ${m} à ${w} px`);
}

test('L123 (m6) — garde : une suite sans barre, ou une barre suivie d\'un menu, est un écart', () => {
  assert.deepEqual(ecartsMonotonie('/', [[1024, 'menu'], [1920, 'menu']]), ['/ : menu à toutes les largeurs (1024 à 1920 px), rien à comparer']);
  assert.deepEqual(ecartsMonotonie('/', [[1024, 'menu'], [1280, 'barre'], [1440, 'menu']]), ['/ : barre à 1280 px mais menu à 1440 px']);
  assert.deepEqual(ecartsMonotonie('/', [[1024, 'menu'], [1280, 'barre'], [1440, 'barre']]), []);
  assert.deepEqual(ecartsMonotonie('/', [[1024, 'barre'], [1920, 'barre']]), []);
});

/** Après un redimensionnement : ResizeObserver, mise à jour de Vue, puis deux images. */
async function redimensionner(page, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
  });
}

// m5 : chargée à 1200 px (barre aux retraits serrés) puis élargie au-delà de 80rem, la barre débordait de
// 66 px (fr) à 85 px (en) : la barre ne change pas de largeur (plafonnée à 72rem), rien ne la remesurait.
// Attendu : après chaque redimensionnement, aucun débordement, aucun contrôle coupé, et le même choix
// barre/menu qu'une page chargée directement à cette largeur.
/** Défauts après chaque étape d'un parcours de largeurs (page chargée à la première, puis redimensionnée). */
async function ecartsDuParcours(env, c, [depart, ...suite]) {
  const { context, page } = await ouvrir(env, { ...c, width: depart });
  const failures = [];
  for (const width of suite) {
    await redimensionner(page, width);
    const m = await mesurer(page);
    const direct = await modeA(env, { ...c, width });
    const ou = `${c.route} ${c.avecEspacements ? 'espacements' : 'sans espacements'}, ${depart} → ${width} px`;
    if (m.nav > 0) failures.push(`${ou} : la barre déborde de ${m.nav} px`);
    if (m.page > 0) failures.push(`${ou} : la page déborde de ${m.page} px`);
    failures.push(...m.defauts.map((d) => `${ou} : ${d}`));
    if (m.mode !== direct) failures.push(`${ou} : ${m.mode}, mais ${direct} chargée directement à ${width} px`);
  }
  await context.close();
  return failures;
}

test('L123 (m5) — chargée à 1200 px puis élargie (ou l\'inverse) : barre et menu remesurés à chaque redimensionnement (fr et en, avec et sans espacements)', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const parcours = [[1200, 1279, 1280, 1300, 1440, 1920], [1920, 1440, 1280, 1200, 1100, 1024]];
  const cas = PAGES.flatMap((p) => [true, false].map((avecEspacements) => ({ ...p, avecEspacements, policesWeb: true })));
  const failures = [];
  for (const c of cas) {
    for (const largeurs of parcours) failures.push(...await ecartsDuParcours(env, c, largeurs));
  }
  assert.deepEqual(failures, []);
});

// m8 : avec prefers-reduced-motion, le chevron de Guides et de Ressources tournait encore en 200 ms.
// Attendu : il change d'état d'un coup (aucune transition ni animation), sans mouvement.
test('L123 (m8) — avec prefers-reduced-motion, le chevron d\'un groupe de la barre change d\'état sans rotation animée', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const { context, page } = await ouvrir(env, { route: '/', width: 1440, avecEspacements: false, reducedMotion: 'reduce' });
  const etats = [];
  for (const id of ['guides', 'ressources']) {
    await page.click(`[data-dropdown="${id}"] > button`);
    etats.push(await page.$eval(`[data-dropdown="${id}"] > button svg`, (svg) => ({
      id: svg.closest('[data-dropdown]').dataset.dropdown,
      duree: getComputedStyle(svg).transitionDuration,
      animations: svg.getAnimations().length,
    })));
    await page.keyboard.press('Escape');
  }
  await context.close();
  assert.deepEqual(etats, [
    { id: 'guides', duree: '0s', animations: 0 },
    { id: 'ressources', duree: '0s', animations: 0 },
  ]);
});
