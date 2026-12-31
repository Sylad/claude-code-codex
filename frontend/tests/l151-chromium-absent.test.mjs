/**
 * L151 — sans le Chromium attendu, un test navigateur échoue au lieu d'être sauté (la porte passait au vert).
 * Entrées réelles : `l25-surtitre-accueil.e2e.test.mjs`, un test navigateur du dépôt, rejoué tel quel, et l'état du
 * cache de la machine relevé le 2026-12-31 avant l'installation : headless shell 1228 et 1255 présents, celui
 * qu'attend playwright-core (`browsers.json`) absent. Avant L151 : « skipped 2 », « fail 0 », code 0.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSTALLER_CHROMIUM } from './lib/e2e-dist.mjs';

const RACINE = fileURLToPath(new URL('../../', import.meta.url));
const FRONTEND = join(RACINE, 'frontend');
const { browsers } = JSON.parse(readFileSync(join(FRONTEND, 'node_modules/playwright-core/browsers.json'), 'utf8'));
const ATTENDU = `chromium_headless_shell-${browsers.find((b) => b.name === 'chromium-headless-shell').revision}`;

/** Cache de navigateurs avec d'autres versions que celle attendue, effacé à la fin du test. */
function cacheSansChromium(t) {
  const cache = mkdtempSync(join(tmpdir(), 'l151-'));
  t.after(() => rmSync(cache, { recursive: true, force: true }));
  for (const version of ['1228', '1255']) mkdirSync(join(cache, `chromium_headless_shell-${version}`));
  return cache;
}

function rejouer(env) {
  const propre = { ...process.env, ...env };
  delete propre.NODE_TEST_CONTEXT; // sinon l'enfant se croit sous-test de ce fichier
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'tests/l25-surtitre-accueil.e2e.test.mjs'],
    { cwd: FRONTEND, env: propre, encoding: 'utf8', timeout: 60_000 });
  const compte = (nom) => Number(new RegExp(`^# ${nom} (\\d+)$`, 'm').exec(r.stdout)?.[1]);
  return { code: r.status, sortie: r.stdout, passes: compte('pass'), echecs: compte('fail'), sautes: compte('skipped') };
}

function verifierEchec(r, message) {
  assert.equal(r.code, 1, r.sortie);
  assert.deepEqual([r.passes, r.echecs, r.sautes], [0, 2, 0], r.sortie);
  assert.ok(r.sortie.includes(message), `« ${message} » absent :\n${r.sortie}`);
}

test('Chromium attendu absent du cache : les tests navigateur échouent et donnent la commande d’installation', (t) => {
  const r = rejouer({ PLAYWRIGHT_BROWSERS_PATH: cacheSansChromium(t) });
  verifierEchec(r, INSTALLER_CHROMIUM);
  assert.ok(r.sortie.includes(ATTENDU), r.sortie);
});

test('playwright-core absent : les tests navigateur échouent aussi', () => {
  const panne = `import M from 'node:module'; const charger = M._load;
    M._load = (nom, ...reste) => { if (nom === 'playwright-core') throw new Error('absent'); return charger(nom, ...reste); };`;
  // NODE_OPTIONS et non un argument : node --test lance chaque fichier dans son propre processus.
  const r = rejouer({ NODE_OPTIONS: `--import data:text/javascript,${encodeURIComponent(panne)}` });
  verifierEchec(r, 'playwright-core ne se charge pas');
});

test('la commande conseillée vise le Chromium attendu et ne retire pas ceux des autres projets', (t) => {
  const cache = cacheSansChromium(t);
  const r = spawnSync('/bin/bash', ['-c', `${INSTALLER_CHROMIUM} --dry-run`],
    { cwd: RACINE, env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: cache }, encoding: 'utf8', timeout: 60_000 });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes(join(cache, ATTENDU)), r.stdout);
  assert.match(INSTALLER_CHROMIUM, / --no-remove /); // cache partagé : sans elle, l'installation fait le ménage
});
