// L74, L150 — balayage du texte orangé sur l'image de fond, partagé par l74-contraste-accent.e2e.test.mjs
// (1440 px) et l74-contraste-accent-390.e2e.test.mjs (390 px). La méthode est décrite dans le premier.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DIST, setupBrowser, worstPixelContrast } from './e2e-dist.mjs';
import { largeursEtRoutes, pagesDeFront } from './de-front.mjs';

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const routes = walk(DIST)
  .filter((f) => f.endsWith('index.html'))
  .map((f) => `/${relative(DIST, f).split(sep).join('/').replace(/index\.html$/, '')}`);

// Marque (data-l74) un exemplaire de chaque forme de texte orangé hors surface opaque ; renvoie leur nombre.
function marquer() {
  const pr = document.createElement('canvas').getContext('2d');
  const rgba = (c) => { pr.clearRect(0, 0, 1, 1); pr.fillStyle = c; pr.fillRect(0, 0, 1, 1); return pr.getImageData(0, 0, 1, 1).data; };
  const oranger = ([r, g, b]) => r > 200 && g > 90 && g < 200 && b < 160 && r - b > 60; // orangés (accent et voisins)
  const surOpaque = (el) => {
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      if (rgba(getComputedStyle(p).backgroundColor)[3] >= 200) return true;
    }
    return false;
  };
  const forme = (el) => {
    const f = [];
    for (let q = el, k = 0; q && k < 3; k++, q = q.parentElement) f.push(`${q.tagName}.${[...q.classList].join('.')}`);
    return f.join('<');
  };
  const seen = new Set();
  let i = 0;
  // Ce que pose le script de césure (L88, src/lib/cesure.mjs : <span> autour d'un mot ou d'une option de
  // code) est refait à chaque changement de taille de la page : ce n'est pas une forme du site, et son
  // texte compte comme celui de l'élément qui le porte.
  const POSE = '[data-cesure], [data-cesure-vu], [data-cesure-copie], [data-cesure-colle]';
  const porteTexte = (el) => [...el.childNodes].some((c) => (c.nodeType === 3 || (c.nodeType === 1 && c.matches(POSE))) && c.textContent.trim());
  for (const el of document.querySelectorAll('main *, body > footer *')) {
    if (el.matches(POSE) || !porteTexte(el)) continue;
    if (el.closest('svg, pre, [aria-hidden="true"]') || !el.getClientRects().length) continue;
    if (!oranger(rgba(getComputedStyle(el).color)) || surOpaque(el)) continue;
    const cle = forme(el);
    if (seen.has(cle)) continue;
    seen.add(cle);
    el.dataset.l74 = String(i++);
  }
  return i;
}

// Mesure un texte marqué à trois distances du haut de la fenêtre ; `noter(off, resultat)` reçoit chaque mesure.
async function mesurerTexte(page, sel, H, noter) {
  for (const off of [72, 180, 320]) {
    await page.evaluate(({ s, o }) => {
      const e = document.querySelector(s);
      window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - o);
    }, { s: sel, o: off });
    const box = await page.locator(sel).boundingBox();
    // Sous la barre fixe (64 px), hors fenêtre, ou trop grand pour une capture : rien à mesurer ici.
    if (!box || box.y < 64 || box.height > 400 || box.y + box.height > H) continue;
    noter(off, await worstPixelContrast(page, sel, { ring: 2 }));
  }
}

/**
 * Le balayage d'une largeur, toutes les pages construites. Un fichier de tests par largeur (L150) : à deux
 * largeurs dans le même fichier, il durait à lui seul presque toute la porte. Les seuils de quantité valent
 * maintenant pour CHAQUE largeur (avant : pour les deux ensemble).
 */
export async function balayerAccents(t, width) {
  const env = await setupBrowser(t);
  if (!env) return;
  assert.ok(routes.length >= 30, `${routes.length} pages dans dist : lancer astro build`);
  const failures = [];
  const mesures = { total: 0 };
  let pire = { worst: Infinity };
  const H = width > 1000 ? 900 : 844;
  await pagesDeFront(env.browser, { deviceScaleFactor: 2 }, largeursEtRoutes([width], routes), async (page, { route }) => {
    await page.setViewportSize({ width, height: H });
    await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const n = await page.evaluate(marquer);
    for (let k = 0; k < n; k++) {
      const sel = `[data-l74="${k}"]`;
      const nom = await page.locator(sel).evaluate((e) => `${e.tagName.toLowerCase()} « ${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)} »`);
      await mesurerTexte(page, sel, H, (off, { worst, glyphs }) => {
        // Un texte orangé marqué dont aucun glyphe n'est reconnu n'est pas un succès (revue L74 r1 :
        // le texte semi-transparent passait ainsi sans être mesuré). Un seul caractère court (puce « · »)
        // ne donne que quelques pixels de glyphe : ils comptent comme une mesure.
        if (glyphs === 0) {
          failures.push(`${route} @${width}px à ${off} px du haut : ${nom} non mesuré (${glyphs} pixels de glyphe)`);
          return;
        }
        mesures.total++;
        if (worst < pire.worst) pire = { worst, ou: `${route} @${width}px à ${off} px : ${nom}` };
        mesures[route] = (mesures[route] ?? 0) + 1;
        if (worst < 4.5) failures.push(`${route} @${width}px à ${off} px du haut : ${nom} ${worst.toFixed(2)}:1`);
      });
    }
  });
  t.diagnostic(`${mesures.total} mesures sur ${routes.length} pages, pire ${pire.worst.toFixed(2)}:1 (${pire.ou})`);
  // Les deux pages du constat doivent avoir été réellement mesurées (un sélecteur muet n'est pas un succès).
  for (const r of ['/case-studies/cadence/', '/case-studies/pourquoi-cadence/']) {
    t.diagnostic(`${r} : ${mesures[r] ?? 0} mesures`);
    assert.ok((mesures[r] ?? 0) >= 12, `${r} : ${mesures[r] ?? 0} mesures seulement`);
  }
  assert.ok(mesures.total > 500, `${mesures.total} mesures seulement`);
  assert.deepEqual(failures, []);
}
