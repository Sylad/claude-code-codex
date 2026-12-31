// L153 — le rapport reprend les relevés réels qu'il cite, valeurs défavorables comprises.
// Vécu (relecture) : il ne citait que la charge sur 1 min (0,17), taisait celles sur 5 et 15 min, la durée déjà
// relevée par L151 sur la même machine, et ne disait ni où ni combien de fois mesurer.
// Sources : docs/mesures/l153/etat.txt (relevé du 31-12) et l151-apres.txt (relevé de L151, commit 502a3b772).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../docs/mesures/l153/${f}`, import.meta.url), 'utf8');
const rapport = lire('rapport.md').replace(/\s+/g, ' ');
const virgules = (s) => s.trim().split(/,?\s+/).map((n) => n.replace('.', ',')).join(' ; ');

test('la charge est citée sur 1, 5 et 15 min', () => {
  assert.ok(rapport.includes(virgules(lire('etat.txt').match(/^charge : (.+)$/m)[1])));
});

test('la durée relevée par L151 est citée avec sa charge de départ et de fin', () => {
  const [, depart, fin, duree] = lire('l151-apres.txt').match(/: ([\d., ]+) au départ ; ([\d., ]+) à la fin ; durée (\d+ min \d+)/);
  for (const attendu of [virgules(depart), virgules(fin), duree]) assert.ok(rapport.includes(attendu), attendu);
});

test('la décision dit où et combien de fois mesurer ; la fragilité de 1260 et la branche de L151 sont dites', () => {
  for (const attendu of ['trois passages sur `dark-blue`', '`mini-blue-ancien/20261231-110146`',
    'npx playwright-core install --only-shell --no-remove chromium']) assert.ok(rapport.includes(attendu), attendu);
});
