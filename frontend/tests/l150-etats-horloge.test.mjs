// L150 (revue du 30-12, défaut majeur) — `l150-navigateur-partage.e2e` se rejoue dans les DEUX états documentés de
// l'horloge des tests (README, « Revue du contenu » : `CCC_ETAT_REVUE='en retard'`). Vécu : son second test
// attendait le jour « à jour » en dur et rougissait en mode « en retard » (2027-02-03 reçu, 2026-11-22 attendu).
// Sans Chromium : les vrais tests du fichier, la vraie horloge (`lib/horloge.mjs`), un navigateur de remplacement
// (`lib/faux-navigateur.mjs`). États : les clés d'ETATS_REVUE, pas une liste recopiée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { ETATS_REVUE } from './lib/horloge.mjs';

const url = (f) => new URL(f, import.meta.url).href;
const SCRIPT = `
import { mock } from 'node:test';
import * as faux from ${JSON.stringify(url('./lib/faux-navigateur.mjs'))};
mock.module(${JSON.stringify(url('./lib/e2e-dist.mjs'))}, { namedExports: { setupBrowser: faux.setupBrowser } });
await import(${JSON.stringify(url('./l150-navigateur-partage.e2e.test.mjs'))});
`;

/** Rejoue les deux premiers tests du fichier (horloge et stockage) dans l'état donné ; rend la sortie de node. */
function rejouer(etat) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // sinon le node lancé se croit sous-processus de la porte et change de rapporteur
  delete env.CCC_ETAT_REVUE;
  if (etat) env.CCC_ETAT_REVUE = etat;
  const r = spawnSync(process.execPath, [
    '--experimental-test-module-mocks', '--no-warnings', '--test-reporter=tap',
    '--test-name-pattern=^(premier|second) test', '--input-type=module', '-e', SCRIPT,
  ], { env, encoding: 'utf8' });
  return `${r.stdout}\n${r.stderr}`;
}

for (const etat of [undefined, ...Object.keys(ETATS_REVUE)]) {
  const nom = etat ? `« ${etat} »` : 'absent';
  test(`CCC_ETAT_REVUE ${nom} : les deux tests de l'horloge partagée passent`, () => {
    const sortie = rejouer(etat);
    assert.match(sortie, /^# pass 2$/m, sortie);
    assert.match(sortie, /^# fail 0$/m, sortie);
    assert.match(sortie, /^# skipped 0$/m, sortie);
  });
}

test('les deux états sont bien deux jours différents, et un état inconnu est refusé', () => {
  assert.deepEqual(Object.keys(ETATS_REVUE), ['à jour', 'en retard']);
  assert.notEqual(ETATS_REVUE['à jour'], ETATS_REVUE['en retard']);
  assert.match(rejouer('demain'), /CCC_ETAT_REVUE : « demain » inconnu/);
});
