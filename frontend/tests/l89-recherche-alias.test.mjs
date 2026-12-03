// L89, 2e passe (revue UX M1, absorbe L129) — la recherche de /learning : comparaison sans accent, sans casse,
// trait d'union lu comme une espace (`normaliserRecherche`), et alias invisibles par fiche (anciens termes
// anglais retirés par L89). Tests purs ; l'effet à l'écran est vérifié par l89-recherche-alias.e2e.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliserRecherche, correspond } from '../src/lib/recherche.mjs';
import { learningEntries } from '../src/data/learning.ts';

test('normaliserRecherche : sans accent, sans casse, trait d’union et espaces repliés', () => {
  assert.equal(normaliserRecherche('Évaluation'), 'evaluation');
  assert.equal(normaliserRecherche('évaluation'), normaliserRecherche('EVALUATION'));
  assert.equal(normaliserRecherche('modèles-de-langage'), 'modeles de langage');
  assert.equal(normaliserRecherche('  Ça   va  '), 'ca va');
  assert.equal(normaliserRecherche('ç œ'), 'c œ'); // seuls les accents (marques combinantes) tombent
});

test('correspond : chaque côté sans accent ; requête vide = tout ; mot absent = rien', () => {
  assert.equal(correspond('Évaluations des agents', 'evaluation'), true);
  assert.equal(correspond('evaluations des agents', 'évaluation'), true);
  assert.equal(correspond('Évaluations des agents', 'evolution'), false);
  assert.equal(correspond('grands modèles-de-langage', 'modeles de langage'), true);
  assert.equal(correspond('quoi que ce soit', ''), true);
  assert.equal(correspond('quoi que ce soit', '   '), true);
});

test('chaque fiche a ses alias en minuscules, sans doublon de ses étiquettes', () => {
  for (const e of learningEntries) {
    assert.ok(Array.isArray(e.alias) && e.alias.length > 0, `${e.id} : aucun alias`);
    for (const a of e.alias) {
      assert.equal(a, a.toLowerCase(), `${e.id} : alias « ${a} » pas en minuscules`);
      assert.ok(!e.tags.includes(a), `${e.id} : alias « ${a} » déjà étiquette`);
    }
  }
});
