// L88, L150 — pages construites, ouverture et taille du texte, partagées par l88-cesure.e2e.test.mjs et
// l88-cesure-balayage.e2e.test.mjs.
import { readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DIST, attendreCesure } from './e2e-dist.mjs';
import { chargerImages } from './coupures.mjs';

function pages(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return pages(p);
    return e.name === 'index.html' ? [`/${relative(DIST, dir).split(sep).join('/')}/`.replace(/^\/\/$/, '/')] : [];
  });
}
/** Toutes les pages construites. */
export const ROUTES = pages(DIST);

export async function ouvrir(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await attendreCesure(page);
  // Le texte des <details> fermés compte aussi (revue L87, m2) : on les ouvre tous.
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await chargerImages(page);
  await attendreCesure(page);
}

export async function taille(page, n) {
  await page.evaluate((v) => { document.documentElement.style.fontSize = v ? `${v}%` : ''; }, n);
  await attendreCesure(page);
}

// U+00AD dans le texte que lisent les aides techniques et que copie le lecteur (hors <script>, hors texte vu
// d'un mot doublé, masqué aux aides techniques et non sélectionnable).
export function shyLisibles() {
  let n = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (t) => (t.parentElement.closest('script, style, [data-cesure-vu]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let t = w.nextNode(); t; t = w.nextNode()) n += t.data.split('­').length - 1;
  return n;
}
