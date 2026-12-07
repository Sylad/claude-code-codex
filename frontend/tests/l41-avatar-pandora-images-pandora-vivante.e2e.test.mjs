// L41 avatar-pandora — étude complétée le 30 novembre 2026 d'après les livraisons d'avatar-pandora notées sur L41
// depuis le 27 octobre : « Le codex a ses propres illustrations » (L17), « Les créatures du bestiaire en images des
// films » (L63), « Chaque fiche montre son sujet tel qu'il est dans les films » (L64), « Pandora s'allume sous tes
// pas » (L32), « Les fiches du codex s'éveillent » (L33), « Des ikrans traversent le ciel » (L34), « Le jour et la
// nuit sur Pandora » (L35), « L'eau ondule sous le doigt » (L36), « Le menu du codex se lit même quand le pollen
// passe derrière » (L67), « Le texte agrandi garde toute la place » (L69), « Les cartes se rangent quand le texte
// grandit » (L70), les titres coupés aux syllabes (L73, L74, L78), « Les vidéos se lisent en entier » (L47), les
// retours de fiche (octobre), « Fiches : paragraphes et titres enfin mis en forme » (L29) et « Codex : une carte
// touchée ouvre sa fiche sans attendre » (L30).
// Attentes tirées des Nouveautés, du README et du plan d'avatar-pandora, pas de l'article. Lit dist :
// `npx astro build` avant.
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

test('R1 — le relevé du 17 novembre et le complément du 30 novembre restent datés comme tels', () => {
  // L139 : l'étude est datée du 7 décembre 2026 (l139-avatar-pandora-decembre.e2e.test.mjs).
  assert.doesNotMatch(t, /Mis à jour le 17 novembre 2026/);
  assert.match(t, /État relu le 17 novembre 2026 ; complété le 30 novembre/);
});

test('R2 — images : plus de « aucune image tierce », images officielles des films créditées', () => {
  assert.doesNotMatch(t, /Aucune image tierce|plus d'image tierce|ni capture des films/);
  assert.doesNotMatch(brut, /sans backend ni image tierce/); // description de la page
  assert.match(t, /« © 20th Century Studios »/);
  assert.match(t, /sous chaque image et sous chaque liste/);
  assert.match(t, /fiche officielle sur Pandorapedia/);
  assert.match(t, /Aucune image de wiki ni de fan/);
});

test('R3 — images : d\'abord des illustrations générées, puis les vrais sujets ; quatre ambiances, deux visuels Eywa', () => {
  assert.match(t, /67 fiches/);
  assert.match(t, /générées en local/);
  assert.match(t, /Stable Diffusion XL/);
  assert.match(t, /quatre ambiances/);
  assert.match(t, /glow snake et la vallée Mo'ara/);
  assert.match(t, /Pas d'image plutôt qu'une image fausse/);
});

test('R4 — Pandora vivante : mousse, cartes qui s\'éveillent, ikrans, jour et nuit, eau', () => {
  assert.match(t, /mousse lumineuse/);
  assert.match(t, /s'éteint en trois secondes/);
  assert.match(t, /autour des mots, jamais dessous/);
  assert.match(t, /dort dans la pénombre/);
  assert.match(t, /spores lumineuses/);
  assert.match(t, /ikran traverse/);
  assert.match(t, /Pandora et Bestiaire/);
  assert.match(t, /« Selon ton heure », « Jour » ou « Nuit »/);
  assert.match(t, /heure locale/);
  assert.match(t, /Metkayina, La Voie de l'eau, le Tulkun, l'Akula et Payakan/);
  assert.match(t, /« Agrandir »/);
});

test('R5 — Pandora vivante : la pause fige tout, le mouvement réduit coupe tout, le menu se lit sur le pollen', () => {
  assert.match(t, /bouton de pause les fige/);
  assert.match(t, /réduire les animations/);
  assert.match(t, /bande de nuit/);
});

test('R6 — texte agrandi : menu rangé, cartes en moins de colonnes, mots coupés aux syllabes, vidéos entières', () => {
  assert.match(t, /se range derrière le bouton menu/);
  assert.match(t, /moins de colonnes/);
  assert.match(t, /entre deux syllabes, avec un trait/);
  assert.match(t, /noms des personnages ne sont jamais coupés/);
  assert.match(t, /descriptions des vidéos se lisent en entier/);
});

test('R7 — parcourir le codex : retour nommé de 44 px, paragraphes et intertitres, carte ouverte sans attendre', () => {
  assert.match(t, /« ← Tous les engins »/);
  assert.match(t, /44 px/);
  assert.match(t, /paragraphes espacés/);
  assert.match(t, /1,6 s/);
});
