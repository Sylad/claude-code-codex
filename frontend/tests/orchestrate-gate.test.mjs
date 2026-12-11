// L41, L42 — porte de tests de la vague (cadence.yaml) : depuis cadence L333, la vague joue `build` PUIS `test`,
// ligne de base comprise ; les tests e2e lisent `dist` (ignoré par git), construit par la porte `build`.
// La commande `test` ne reconstruit donc plus le site (le build serait joué deux fois à chaque passe).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const { parse } = createRequire(new URL('../package.json', import.meta.url))('yaml');
const CONFIG = parse(readFileSync(new URL('../../cadence.yaml', import.meta.url), 'utf8'));
// cadence 3.0.0 : la clé s'appelle porte: (cadence migrate) ; le precheck des vagues est retiré.
const ORCHESTRATE = CONFIG.porte ?? CONFIG.orchestrate;

// L140 (cadence L842/L1027) : test déclaré en parties { dir, run, replay } pour que la porte rejoue seuls les
// fichiers rouges ; jamais porte.testReplay ni une commande enchaînée par && (lanceur non reconnu).
const PARTIES = ORCHESTRATE.test;

test('L42 — porte.test lance la suite sans reconstruire le site', () => {
  assert.ok(Array.isArray(PARTIES) && PARTIES.length === 1, 'porte.test : une liste d\'une partie');
  const [p] = PARTIES;
  assert.equal(p.dir, 'frontend');
  assert.match(p.run, /npm test/);
  assert.doesNotMatch(p.run, /astro build|npm run build/);
});

test('L140 — rejeu seul des rouges : replay node --test {files}, sans && ni testReplay', () => {
  for (const p of PARTIES) {
    assert.match(p.replay, /node --test \{files\}$/);
    for (const cmd of [p.run, p.replay]) assert.doesNotMatch(cmd, /&&/);
    assert.match(p.run, /avec-node\.sh/);
    assert.match(p.replay, /avec-node\.sh/);
  }
  assert.equal(ORCHESTRATE.testReplay, undefined);
});

test('L41 — porte.build est la porte de construction', () => {
  assert.match(ORCHESTRATE.build, /astro build/);
});
