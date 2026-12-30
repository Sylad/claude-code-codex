// L16, L150 — la mesure de page-hero.e2e.test.mjs à 1024, 1440 et 1920 px, dans son propre fichier pour que
// les deux moitiés tournent en même temps. Lit le site CONSTRUIT : lancer `npx astro build` avant.
import test from 'node:test';
import { GRANDES, mesurerEntetes } from './lib/page-hero.mjs';

// Appelé ici, pas dans lib/ : un rouge doit porter le nom de ce fichier (voir mesurerEntetes).
const sousTest = (parent, nom, options, corps) => parent.test(nom, options, corps);

test('PageHero : sur-titre, titre et chapeau ≥ 4,5:1 au pire pixel (1024, 1440 et 1920 px, 3 défilements, toutes les pages)', { concurrency: GRANDES.length }, (t) => mesurerEntetes(t, GRANDES, sousTest));
