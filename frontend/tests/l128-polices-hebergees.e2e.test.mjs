// L128 (D-53) — polices hébergées par le site. Critères tirés de la consigne du lot :
//  R1 aucune page du build (dist) ne référence fonts.googleapis.com ni fonts.gstatic.com ;
//  R2 chaque fichier cité par un @font-face existe dans dist ; font-display: swap partout ;
//  R3 mêmes familles et graisses qu'avant (Inter 400/500/600/700, JetBrains Mono 400/500) ;
//  R4 préchargement de la seule graisse principale (Inter, alphabet latin) sur les pages du site.
// Lit le site CONSTRUIT : lancer `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIST } from './lib/e2e-dist.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const BINAIRES = new Set(['.woff2', '.woff', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.mp4', '.webm', '.avif']);

function fichiers(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name));
}

function exigerDist() {
  assert.ok(existsSync(join(DIST, 'index.html')), 'dist absent : lancer `npx astro build` avant');
}

/** Fichier de dist copié tel quel de public/ (schémas autonomes d'archify : police embarquée en data:). */
const copieDePublic = (f) => existsSync(join(PUBLIC, relative(DIST, f)));

/** @font-face des feuilles du build (fichiers .css et <style> des pages) ; `site` : sans les copies de public/. */
function facesDuBuild({ site = false } = {}) {
  const textes = fichiers(DIST).filter((f) => !site || !copieDePublic(f)).flatMap((f) => {
    if (f.endsWith('.css')) return [readFileSync(f, 'utf8')];
    if (f.endsWith('.html')) return [...readFileSync(f, 'utf8').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
    return [];
  });
  return textes.flatMap((t) => [...t.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => {
    const corps = m[1];
    const prop = (k) => corps.match(new RegExp(`(?:^|;|\\s)${k}\\s*:\\s*([^;]+)`))?.[1].trim();
    return {
      famille: prop('font-family')?.replace(/["']/g, ''),
      graisse: prop('font-weight'),
      display: prop('font-display'),
      plage: prop('unicode-range') ?? '',
      urls: [...corps.matchAll(/url\(([^)]*)\)/g)].map((u) => u[1].trim().replace(/^["']|["']$/g, '')),
    };
  }));
}

test('R1 — aucun fichier du build ne référence fonts.googleapis.com ni fonts.gstatic.com', () => {
  exigerDist();
  const fautifs = fichiers(DIST)
    .filter((f) => !BINAIRES.has(extname(f).toLowerCase()))
    .filter((f) => /fonts\.(googleapis|gstatic)\.com/.test(readFileSync(f, 'utf8')))
    .map((f) => relative(DIST, f));
  assert.deepEqual(fautifs, []);
});

/** Écarts d'une face : font-display, et chaque url() servie par le site et présente dans dist. */
function ecartsFace(f) {
  const nom = `${f.famille} ${f.graisse}`;
  const ecarts = [];
  if (f.display !== 'swap') ecarts.push(`${nom} : font-display ${f.display ?? 'absent'}`);
  if (f.urls.length === 0) ecarts.push(`${nom} : aucune url()`);
  for (const u of f.urls) {
    if (u.startsWith('data:')) continue; // police embarquée : aucun fichier à télécharger
    if (!u.startsWith('/')) ecarts.push(`${nom} : ${u} n'est pas servi par le site`);
    else if (!existsSync(join(DIST, u))) ecarts.push(`${nom} : ${u} absent de dist`);
  }
  return ecarts;
}

test('R2 — chaque fichier cité par un @font-face existe dans dist, servi par le site, font-display: swap', () => {
  exigerDist();
  const faces = facesDuBuild();
  assert.ok(faces.length > 0, 'aucun @font-face dans le build');
  assert.deepEqual(faces.flatMap(ecartsFace), []);
});

test('R3 — mêmes familles et graisses qu\'avec Google Fonts : Inter 400-700, JetBrains Mono 400-500', () => {
  exigerDist();
  const graisses = {};
  for (const f of facesDuBuild({ site: true })) {
    graisses[f.famille] ??= new Set();
    graisses[f.famille].add(f.graisse);
  }
  const trie = (s) => [...(s ?? [])].sort();
  assert.deepEqual(Object.keys(graisses).sort(), ['Inter', 'JetBrains Mono']);
  assert.deepEqual(trie(graisses.Inter), ['400', '500', '600', '700']);
  assert.deepEqual(trie(graisses['JetBrains Mono']), ['400', '500']);
});

test('R4 — chaque page du site précharge une seule police : Inter latin, celle du texte courant', () => {
  exigerDist();
  const PRECHARGE = '/fonts/inter-latin.woff2';
  // La police préchargée est bien celle qu'utilise le texte latin en Inter 400 (sinon préchargement perdu).
  // U+0000-00FF, que le minifieur écrit U+??.
  const latin = /U\+(?:0{1,4}-0{0,2}FF|\?\?)(?![0-9A-F?])/i;
  const faceLatine = facesDuBuild({ site: true }).find((f) => f.famille === 'Inter' && f.graisse === '400' && latin.test(f.plage));
  assert.deepEqual(faceLatine?.urls, [PRECHARGE]);
  const ecarts = [];
  const pages = fichiers(DIST).filter((f) => f.endsWith('.html') && !copieDePublic(f));
  assert.ok(pages.length > 50, `trop peu de pages du site (${pages.length})`);
  for (const f of pages) {
    const html = readFileSync(f, 'utf8');
    const polices = [...html.matchAll(/<link\b[^>]*\brel="preload"[^>]*>/g)].map((m) => m[0]).filter((l) => /\bas="font"/.test(l));
    const nom = relative(DIST, f);
    if (polices.length !== 1) { ecarts.push(`${nom} : ${polices.length} police(s) préchargée(s)`); continue; }
    const [lien] = polices;
    if (!lien.includes(`href="${PRECHARGE}"`)) ecarts.push(`${nom} : précharge ${lien}`);
    if (!/\bcrossorigin\b/.test(lien)) ecarts.push(`${nom} : préchargement sans crossorigin (téléchargé deux fois)`);
    if (!lien.includes('type="font/woff2"')) ecarts.push(`${nom} : préchargement sans type font/woff2`);
  }
  assert.deepEqual(ecarts, []);
});
