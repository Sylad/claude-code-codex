// L16 — PageHero : sur-titre, titre et chapeau posés sur l'image de fond du site, mesurés au
// PIRE PIXEL sous les glyphes (pas sur la couleur déclarée) à 320, 390, 768, 1024, 1440 et 1920 px, en haut de page et défilé (le fond est fixe : ce qui est sous le texte change avec la largeur et le défilement), sur TOUTES les
// pages qui utilisent PageHero (trouvées dans src/pages, pas listées à la main).
// Lit le site CONSTRUIT : lancer `npx astro build` avant. « skip » sans playwright-core/Chromium.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { PETITES, mesurerEntetes, routes } from './lib/page-hero.mjs';

const fichier = (r) => (r.endsWith('.html') ? join(DIST, r) : join(DIST, r, 'index.html'));

test('PageHero est utilisé par plusieurs pages (le test les trouve)', () => {
  assert.ok(routes.length >= 10, `${routes.length} pages trouvées`);
  for (const r of routes) assert.ok(existsSync(fichier(r)), `${r} absente de dist : lancer astro build`);
});

// Appelé ici, pas dans lib/ : un rouge doit porter le nom de ce fichier (voir mesurerEntetes).
const sousTest = (parent, nom, options, corps) => parent.test(nom, options, corps);

test('PageHero : sur-titre, titre et chapeau ≥ 4,5:1 au pire pixel (320, 390 et 768 px, 3 défilements, toutes les pages)', { concurrency: PETITES.length }, (t) => mesurerEntetes(t, PETITES, sousTest));
