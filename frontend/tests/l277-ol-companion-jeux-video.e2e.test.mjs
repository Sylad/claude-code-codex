// L277 ol-companion — étude complétée le 3 décembre 2026 d'après deux livraisons d'ol-companion du 2 décembre :
// « Jeux vidéo : page Football Manager mieux rangée, une seule source par bloc » (L276, 1740b7c) et
// « Jeux vidéo : une info sans source le dit, colonnes alignées sur grand écran » (L278, adb1f0e).
// Attentes tirées des entrées Nouveautés d'ol-companion (et de celle du 11-10, L25, qui crée la page), pas de
// l'article. Lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const brut = readFileSync(join(DIST, 'case-studies/ol-companion/index.html'), 'utf8');
// Balises retirées par un parcours linéaire (pas d'expression `<[^>]+>`, super-linéaire : sonarjs).
const sansBalises = (html) => html.split('<').map((morceau, i) => (i === 0 ? morceau : morceau.slice(morceau.indexOf('>') + 1))).join(' ');
const t = sansBalises(brut).replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;| | /g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ');

test('R1 — l\'étude est datée du 3 décembre 2026 ; les relevés du 22 et du 30 novembre restent datés comme tels', () => {
  assert.match(t, /Mis à jour le 3 décembre 2026/);
  assert.doesNotMatch(t, /Mis à jour le 30 novembre 2026/);
  assert.match(t, /État relu d'après son README, ses Nouveautés et son plan le 22 novembre 2026 ; complété le 30 novembre/);
  assert.match(t, /puis le 3 décembre par la page Jeux vidéo de FC Noobz/);
  assert.match(t, /≈ 1 950 cas de test au 22 novembre 2026/);
});

test('R2 — la page Jeux vidéo est présentée : Football Manager sous FC Noobz, fichier relu à la main, date de vérification', () => {
  assert.match(t, /Jeux vidéo/);
  assert.match(t, /Football Manager/);
  assert.match(t, /relu à la main/);
  assert.match(t, /« Infos vérifiées le … »/);
});

test('R3 — L276 : « Mises à jour » sous « Dernière sortie » à gauche ; L278 : les deux colonnes finissent à la même hauteur', () => {
  assert.match(t, /juste sous « Dernière sortie », dans la colonne de gauche/);
  assert.match(t, /les deux colonnes finissent à la même hauteur/);
});

test('R4 — L276 : une seule ligne « Source » par bloc, et laquelle vient d\'où quand les pages diffèrent', () => {
  assert.match(t, /une seule ligne « Source »/);
  assert.match(t, /huit fois « Source : footballmanager\.com »/);
  assert.match(t, /« 27\.1\.1 : fmscout\.com · 27\.1\.0 : footballmanager\.sega\.com »/);
  // Pas tous les blocs : « Prochaine sortie », « Éditions précédentes » et « La série » n'ont aucune ligne Source
  // dans les données livrées (adb1f0e). La généralisation de la première passe ne doit pas revenir.
  assert.doesNotMatch(t, /chaque bloc se termine par une seule ligne/i);
  assert.match(t, /un bloc qui cite une source se termine par une seule ligne « Source »/);
  assert.match(t, /« Prochaine sortie », « Éditions précédentes » et « La série » n'en affichent pas/);
});

test('R5 — L278 : une info sans source le dit, un bloc sans aucune source aussi', () => {
  assert.match(t, /« Nouveauté B : source non relevée »/);
  assert.match(t, /« Source non relevée »/);
  // Jamais l'ancienne promesse « sous chaque info, une source » : elle est fausse depuis L276.
  assert.doesNotMatch(t, /sous chaque info/i);
});

test('R6 — L276 : liens de source avec icône, nouvel onglet annoncé au lecteur d\'écran ; plateformes dans les mots de l\'article cité', () => {
  assert.match(t, /icône de lien externe/);
  assert.match(t, /s'ouvrent dans un nouvel onglet/);
  assert.match(t, /PC\/Mac \(Steam, Epic Games, Microsoft Store, Xbox Game Pass, PC Game Pass\), console \(Xbox, PS5\), Touch sur Apple Arcade et Mobile sur Netflix/);
});

test('R7 — L278 : deux-points à la française, collés par une espace fine insécable (U+202F) au mot qui précède', () => {
  assert.match(t, /espace fine/);
  // Dans le HTML brut, la citation garde l'espace fine insécable : elle ne se coupe pas avant le deux-points.
  assert.match(brut, /Touch\u202f:[ \u00a0]Apple Arcade/);
  assert.doesNotMatch(brut, /Touch[ \u00a0]:/);
});

test('R8 — la capture de la Nouveauté L278 est publiée, avec son texte alternatif et sa date', () => {
  const src = '/case-studies/ol-companion/05-jeux-video.png';
  assert.ok(brut.includes(`src="${src}"`), 'capture absente de la page');
  assert.ok(statSync(join(DIST, src)).size > 0);
  // Le texte alternatif est celui de la Nouveauté L278 (attribut alt, hors du texte sans balises).
  // L92 : insécable devant « : » (src/lib/ponctuation-haute.mjs), attributs compris : U+00A0 exactement
  // (L132 : une espace ordinaire ou une fine insécable devant « : » est une régression).
  assert.match(brut, /alt="Page Jeux vidéo à 1280 px de large\u00a0: [^"]*Les deux colonnes finissent à la même hauteur/);
  assert.match(t, /Capture du 2 décembre 2026/);
});
