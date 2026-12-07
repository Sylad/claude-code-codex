// L138 — le détecteur de typographie française (tests/lib/typo-fr.mjs) après les revues r4 de L133 (04-12) :
// chaque trou relevé est vu, chaque faux positif relevé passe. Chaque cas « trou » ci-dessous était VERT sur le
// détecteur de L133 (rien signalé) ; chaque cas « faux positif » y était ROUGE. La garde des pages construites est
// dans l138-etudes-insecables.e2e.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ecartsInsecables, ecartsFormatAnglais, prosePage } from './lib/typo-fr.mjs';

const NBSP = ' ';
const FINE = ' ';

const propre = (texte) => assert.deepEqual(ecartsInsecables(texte), [], `« ${texte} »`);

const TROUS = [
  // Point décimal sans zéro en tête, ou multiplicateur collé.
  ['risk .65', 'point décimal'], ['risk .65. Output', 'point décimal'], ['un gain x2.5 mesuré', 'point décimal'],
  // Millier à l'anglaise suivi d'une virgule de la phrase.
  ['6,000, puis', 'milliers séparés par une virgule'],
  // Signe collé au chiffre qui suit.
  ['Résultat!2', 'signe collé au mot qui le suit'], ['Pourquoi?3 fois', 'signe collé au mot qui le suit'],
  // Symbole monétaire séparé du nombre par deux espaces.
  ['€  0,10', 'symbole monétaire devant le nombre'], [`€${NBSP}${NBSP}0,10`, 'symbole monétaire devant le nombre'],
  // Deux insécables dans une URL : la première suivie d'une autre espace était tenue pour une fin d'adresse.
  [`voir https://example.test/a${NBSP}${NBSP}/b`, 'insécable dans une URL'],
  [`voir https://example.test/a${NBSP}${NBSP}: oui`, 'insécable dans une URL'],
  // Téraoctets.
  ['2 TB de disque', 'nombre séparé de son unité'], ['NVMe 2 To', 'nombre séparé de son unité'], ['2TB de disque', 'unité collée au nombre'],
];

test('L138 — trous : chaque forme fautive relevée par les revues est vue', () => {
  for (const [texte, motif] of TROUS) {
    const e = ecartsInsecables(texte);
    assert.ok(e.some((x) => x.startsWith(motif)), `« ${texte} » : « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
});

const JUSTES = [
  // Décimale française à trois chiffres suivie de son unité.
  'en 2,125 secondes', `en 2,125${NBSP}s, 1,250${NBSP}Go`,
  // « stars » dans un chemin d'adresse n'est pas de la prose.
  'l\'API kodza.dev/api/stars répond', 'https://kodza.dev/api/stars',
  // URL suivie de « ! » (fine insécable) puis d'un signe qui ne continue pas l'adresse.
  `(voir https://example.test/docs${FINE}!)`, `«${NBSP}voir https://example.test/docs${FINE}!${NBSP}»`, `voir https://example.test/docs${FINE}!"`,
  // Version d'un protocole, après une barre.
  'HTTP/1.1 et HTTP/2 200, puis HTTP/2 404',
  // Date et heure ISO 8601.
  'relevé le 2026-12-04T10:30:00.000Z, puis le 2026-12-04T10:30+01:00', 'à 10:30:00.5 précises',
  // Un chiffre dans un nom suivi d'un mot qui ressemble à une unité (« s'est »), et une fin de bloc avant ★.
  'le cluster sous WSL2 s\'est arrêté', `Apache-2.0\n★ 87,5${NBSP}k étoiles`,
];

test('L138 — faux positifs : ce qui est juste passe, le vrai écart voisin reste vu', () => {
  for (const texte of JUSTES) assert.deepEqual(ecartsInsecables(texte), [], `« ${texte} »`);
  for (const [texte, motif] of [['6,000 lignes', 'milliers séparés par une virgule'], ['les stars.', '« stars »'],
    ['Voir https://example.test/docs!', 'aucune espace devant le signe']]) {
    assert.ok(ecartsInsecables(texte).some((x) => x.startsWith(motif)), `« ${texte} » : « ${motif} » attendu`);
  }
});

test('L138 — prosePage : attributs, code en ligne et phrase anglaise marquée', () => {
  // Un attribut dont la valeur contient « > » ne fuit pas dans la prose.
  const attributs = prosePage(`<main><p>Voir <img alt="a > b : c 6.1k" src="x.png"> et <a title="x 2 200 y">le lien</a>.</p></main>`);
  assert.ok(!attributs.includes('6.1k') && !attributs.includes('2 200'), JSON.stringify(attributs));
  assert.deepEqual(ecartsInsecables(attributs), []);
  // Un <code> retiré laisse un mot : la ponctuation qui le suit s'y lie (« avec <code>x</code> : »).
  propre(prosePage(`<main><p>chargé avec <code>x</code>${NBSP}: rien, puis <kbd>Ctrl</kbd>${FINE}?</p></main>`));
  assert.equal(ecartsInsecables(prosePage('<main><p>chargé avec <code>x</code> : rien</p></main>')).length, 1);
  // Une citation de tiers entre guillemets : les guillemets se lient à elle.
  propre(prosePage(`<main><p>Le libellé «${NBSP}<span data-texte-tiers>6k</span>${NBSP}».</p></main>`));
  // Une phrase en anglais marquée lang="en" suit la typographie anglaise ; non marquée, elle est lue.
  propre(prosePage('<main><p>Fix <span lang="en">no "Great question!" / "Absolutely!"</span></p></main>'));
  assert.ok(ecartsInsecables(prosePage('<main><p>Fix <span>no "Great question!" / "Absolutely!"</span></p></main>')).length > 0);
  // Le niveau « format seul » des études voit lui aussi les nouveaux cas de format.
  for (const t of ['risk .65', 'x2.5', '6,000, puis', '€  0,10', '2TB']) assert.ok(ecartsFormatAnglais(t).length > 0, t);
});
