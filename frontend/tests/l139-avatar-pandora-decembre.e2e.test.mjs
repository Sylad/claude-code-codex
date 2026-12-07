// L139 — étude avatar-pandora rafraîchie le 7 décembre 2026 d'après les livraisons d'avatar-pandora du 1er au
// 4 décembre : L54 (933a08b, « Texte agrandi : bouton pause et sur-titres qui suivent la taille réglée »), L23 (125e205,
// « Un codex plus riche »), L86 (abf15a2, « Les quatre images d'ambiance disent d'où elles viennent »), L87 (7584981,
// « Les travaux livrés du plan de travail sont comptés comme faits »).
// Attentes tirées des Nouveautés, du README, du plan (L84 : sept sources sans adresse jusqu'au 07-12) et des commits d'avatar-pandora (87 pages au build, 73 fiches de codex
// dans frontend/src/content à 7584981), pas de l'article. Lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const brut = readFileSync(join(DIST, 'case-studies/avatar-pandora/index.html'), 'utf8');
// Balises retirées par un parcours linéaire (une expression `<[^>]+>` est super-linéaire : sonarjs).
const sansBalises = (html) => html.split('<').map((morceau, i) => (i === 0 ? morceau : morceau.slice(morceau.indexOf('>') + 1))).join(' ');
const t = sansBalises(brut).replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;| | /g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ');

test('R1 — l\'étude est datée du 7 décembre 2026 et dit ce que ce rafraîchissement couvre', () => {
  assert.match(t, /Mis à jour le 7 décembre 2026/);
  assert.doesNotMatch(t, /Mis à jour le 30 novembre 2026/);
  assert.match(t, /puis le 7 décembre par celles du 1er au 4 décembre/);
});

test('R2 — le décompte suit le build : 87 pages, 73 fiches ; plus de « 81 pages » ni de « près de 70 »', () => {
  assert.doesNotMatch(t, /81 pages|Près de 70/);
  assert.match(t, /73 fiches/);
  assert.match(t, /87 pages au build/);
  assert.match(brut, /87 pages — accueil/); // diagramme d'architecture
  assert.match(t, /Testé sur toutes les pages construites/);
});

test('R3 — L23 : nouvelles fiches, films à venir, Peylak corrigé, sources avec adresse, visuel par défaut', () => {
  for (const nom of ['Tlalim', 'médusoïde', 'windray', 'nightwraith', '« Avatar 4 »', '« Avatar 5 »']) assert.ok(t.includes(nom), nom);
  assert.match(t, /décembre 2029 et décembre 2031/);
  assert.match(t, /Peylak[^.]{0,40}chef des Marchands du vent/);
  assert.match(t, /mots publiés cette année par Paul Frommer/);
  // Sept sources sans adresse jusqu'à L84 d'avatar-pandora (livré le 07-12) : l'article ne dit pas « chaque » au 2 décembre.
  assert.doesNotMatch(t, /Chaque source citée a son adresse/);
  assert.match(t, /sources sont citées en fin de fiche avec leur adresse \(les sept qui n'en avaient pas encore l'ont reçue le 7 décembre\)/);
  assert.match(t, /cinq nouvelles fiches gardent le visuel par défaut/);
});

test('R4 — L86 : la légende exacte des quatre images générées, sous le bandeau et l\'image agrandie', () => {
  assert.match(t, /« Image générée pour Eywa avec Stable Diffusion XL 1\.0 \(Stability AI\), licence CreativeML Open RAIL\+\+-M »/);
  assert.match(t, /l'atmosphère de Pandora, sa nuit bioluminescente, les Anurai et les Tipani/);
  assert.match(t, /sous le bandeau et sous l'image agrandie/);
});

test('R5 — L54 : ciel et pause de l\'accueil ne recouvrent plus logo ni liens ; à 320 px, sans défiler à la police normale seulement', () => {
  assert.match(t, /ne recouvrent plus ni le logo ni les liens/);
  assert.match(t, /« À propos » et « Plan de travail »/);
  // Sources : ef040f8 (à 320 px, le logo commence sous les ronds quelle que soit la police ; 320×568 à la police
  // normale ne défile pas) et 2bcb39e (au texte agrandi, les ronds sont en absolute et défilent avec la page) :
  // l'accueil ne tient pas sur un écran à toute taille de police (revue L139 du 07-12).
  assert.match(t, /320 pixels de large\), le logo commence lui aussi sous les deux ronds, quelle que soit la police/);
  assert.match(t, /à la police normale, l'accueil y tient sur un écran sans défiler, et au texte agrandi il défile/);
  assert.doesNotMatch(t, /c'est vrai à toute taille de police|tient toujours sur un écran sans défiler/);
});

test('R6 — L87 : un travail livré compte toutes ses étapes comme faites', () => {
  assert.match(t, /un travail livré affiche toutes ses étapes comme faites/);
  assert.match(t, /« 0 étape faite sur 1 »/);
});
