// L205 finance-tracker — étude complétée le 30 novembre 2026 d'après deux livraisons de finance-tracker :
// « Titulaire à vérifier : un choix se défait, un échec se dit en français » (L202) et
// « Relevé : la comparaison avec le mois précédent dit pourquoi elle manque » (L203).
// Attentes tirées des entrées Nouveautés de finance-tracker, pas de l'article. Lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const brut = readFileSync(join(DIST, 'case-studies/finance-tracker/index.html'), 'utf8');
// Balises retirées par un parcours linéaire (une expression `<[^>]+>` est super-linéaire : sonarjs).
const sansBalises = (html) => html.split('<').map((morceau, i) => (i === 0 ? morceau : morceau.slice(morceau.indexOf('>') + 1))).join(' ');
const t = sansBalises(brut).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  .replace(/&nbsp;| | /g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ');

test('R1 — l\'étude est datée du 30 novembre 2026 et dit ce qui a été relu ce jour-là', () => {
  assert.match(t, /Mis à jour le 30 novembre 2026/);
  assert.doesNotMatch(t, /Mis à jour le 21 novembre 2026/);
  // Le relevé du 21-11 reste daté comme tel : rien n'a été recompté le 30.
  assert.match(t, /État relu d'après son README, ses 97 Nouveautés et son plan le 21 novembre 2026 ; complété le 30 novembre/);
  assert.match(t, /environ 1 780 cas de test au 21 novembre 2026/);
});

test('R2 — titulaire écarté : encadré « Titulaire à vérifier », mention dans l\'Historique, deux choix', () => {
  assert.match(t, /« Titulaire à vérifier »/);
  assert.match(t, /« titulaire à vérifier »/);
  assert.match(t, /Historique/);
  assert.match(t, /« Valider le nouveau titulaire »/);
  assert.match(t, /« Garder le titulaire affiché »/);
});

test('R3 — un choix se défait : « Laisser le titulaire inconnu », rappel « Nom lu laissé de côté », « Revenir sur ce choix »', () => {
  assert.match(t, /« Laisser le titulaire inconnu »/);
  assert.match(t, /« Nom lu laissé de côté »/);
  assert.match(t, /« Revenir sur ce choix »/);
  assert.match(t, /ré-analysé/);
});

test('R4 — un échec se dit en français, avec quoi faire ; relevé tranché ailleurs : « Recharger le relevé »', () => {
  assert.match(t, /vérifier la connexion/);
  assert.match(t, /réessayer dans un instant/);
  assert.match(t, /« Recharger le relevé »/);
});

test('R5 — validation : seuls les relevés en attente au même nom exact sont validés avec lui', () => {
  assert.match(t, /exactement le même nom/);
});

test('R6 — carte Débits : les trois raisons d\'une comparaison absente, et plus d\'erreur sur le plus ancien relevé', () => {
  assert.match(t, /« Pas de relevé en avril 2026 : importe-le pour comparer les débits\. »/);
  assert.match(t, /« nouveau »/);
  assert.match(t, /liste des relevés n'a pas pu être lue/);
  assert.match(t, /« Relevé d'août 2026 illisible : réimporte-le pour comparer les débits\. »/);
  assert.match(t, /plus ancien relevé ne produit plus d'erreur/);
});
