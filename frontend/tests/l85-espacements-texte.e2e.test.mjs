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

async function ouvrir(env, { route, width, avecEspacements = true, reducedMotion = 'no-preference' }) {
  const context = await env.browser.newContext({ viewport: { width, height: 800 }, reducedMotion });
  const page = await context.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (avecEspacements) await page.addInitScript(espacements);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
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
