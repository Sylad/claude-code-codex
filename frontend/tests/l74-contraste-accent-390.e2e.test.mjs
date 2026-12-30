// L74, L150 — le balayage de l74-contraste-accent.e2e.test.mjs à 390 px, dans son propre fichier pour que les
// deux largeurs tournent en même temps. Méthode et raisons : l'en-tête de ce premier fichier.
// Lit le site CONSTRUIT : lancer `npx astro build` avant.
import test from 'node:test';
import { balayerAccents } from './lib/accents.mjs';

test('L74 — texte orangé sur le fond fixe ≥ 4,5:1 au pire pixel, toutes les pages, 390 px, en haut de fenêtre', { timeout: 900_000 }, (t) => balayerAccents(t, 390));
