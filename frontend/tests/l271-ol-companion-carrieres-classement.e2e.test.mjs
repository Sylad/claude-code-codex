// L271 ol-companion — étude complétée le 30 novembre 2026 d'après les livraisons d'ol-companion :
// « FC Noobz : mes carrières Football Manager, édition par édition » et « Mes carrières : saisons lisibles… » (L121),
// « Compositions : les lignes de la formation de nouveau alignées » (L269),
// « Classement : le prochain adversaire de chaque club » (L273),
// « Carte Ligue 1 : des marqueurs plus gros… » (L272) et « …qui se détachent aussi sur la carte claire » (L275).
// Attentes tirées des entrées Nouveautés d'ol-companion, pas de l'article. Lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const brut = readFileSync(join(DIST, 'case-studies/ol-companion/index.html'), 'utf8');
// Balises retirées par un parcours linéaire (une expression `<[^>]+>` est super-linéaire : sonarjs).
const sansBalises = (html) => html.split('<').map((morceau, i) => (i === 0 ? morceau : morceau.slice(morceau.indexOf('>') + 1))).join(' ');
const t = sansBalises(brut).replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;| | /g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ');

// L277 (3 décembre) : l'étude a été redatée par un rafraîchissement postérieur ; la date courante est vérifiée
// par tests/l277-ol-companion-jeux-video.e2e.test.mjs. Ici : le complément du 30 novembre reste dit et daté.
test('R1 — le complément du 30 novembre 2026 reste daté ; le relevé du 22 novembre reste daté comme tel', () => {
  assert.doesNotMatch(t, /Mis à jour le 22 novembre 2026/);
  assert.match(t, /État relu d'après son README, ses Nouveautés et son plan le 22 novembre 2026 ; complété le 30 novembre/);
  assert.match(t, /≈ 1 950 cas de test au 22 novembre 2026/);
});

test('R2 — Mes carrières : tuile qui remplace « Palmarès virtuel », saisons par édition, aucune carrière importée, jeu vidéo', () => {
  assert.match(t, /« Mes carrières »/);
  assert.match(t, /« Palmarès virtuel »/);
  assert.match(t, /édition de Football Manager/);
  assert.match(t, /division/);
  assert.match(t, /titres gagnés/);
  assert.match(t, /saison en cours/);
  assert.match(t, /aucune carrière n'est encore importée/);
  assert.match(t, /sauvegardes du jeu ou saisie à la main/);
  assert.match(t, /parties de jeu vidéo, pas de vrais matchs/);
});

test('R3 — Mes carrières : deux lignes par saison au téléphone, « Réessayer » garde le clavier', () => {
  assert.match(t, /l'année et la place d'abord, la division dessous/);
  assert.match(t, /« Réessayer » ne fait plus perdre sa place au clavier/);
});

test('R4 — Compositions : une ligne par rang de la formation, le nom long prend de la place, coupure en syllabes avec trait d\'union', () => {
  assert.match(t, /ses voisins en cèdent/);
  assert.match(t, /entre deux syllabes avec un trait d'union/);
});

test('R5 — Classement : prochain adversaire (écusson, « Dom. » / « Ext. »), bulle au toucher ou à Entrée, Échap, bascule téléphone', () => {
  assert.match(t, /prochain adversaire en championnat de chaque club/);
  assert.match(t, /écusson/);
  assert.match(t, /« Dom\. » ou « Ext\. »/);
  assert.match(t, /touche Entrée/);
  assert.match(t, /Échap la ferme/);
  assert.match(t, /« Bilan \| Proch\. »/);
  assert.match(t, /colonnes G, N et P/);
});

test('R6 — Classement : une case vide dit pourquoi ; données de football-data.org, citées sous le tableau', () => {
  assert.match(t, /trêve, saison terminée, match reporté ou données indisponibles/);
  assert.match(t, /prochains adversaires du classement/);
  assert.match(t, /classement \(prochains adversaires\)/);
});

test('R7 — Carte Ligue 1 : ronds de 22 px (26 pour Lyon), zone de toucher jusqu\'à 44 px et au moins 24, contour double', () => {
  assert.match(t, /22 pixels au lieu de 14, et 26 au lieu de 18 pour Lyon/);
  assert.match(t, /jusqu'à 44 pixels/);
  assert.match(t, /au moins 24 pixels/);
  assert.doesNotMatch(t, /zone cliquable de 24 × 24 px/);
  assert.match(t, /anneau sombre à l'extérieur et un anneau clair à l'intérieur/);
  assert.match(t, /légende sous la carte montre les mêmes ronds/);
});
