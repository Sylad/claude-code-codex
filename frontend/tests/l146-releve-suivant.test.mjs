// L146 — le relevé des leçons change chaque lundi : une publication postérieure à la revue du 30-12 ne doit
// pas faire refuser le site. On donne au test du JSON versionné la publication du lundi suivant, telle quelle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { empreinte } from '../src/lib/lecons.mjs';

const CIBLE = fileURLToPath(new URL('./l142-lecons.test.mjs', import.meta.url));
const LECON = {
  date: '2027-01-04', regle: 'Une leçon publiée la semaine suivante', quand: 'le lead publie un lundi',
  mecanisme: 'le relevé suivant remplace le précédent', chiffre: '1 leçon',
};

/** Rejoue « le JSON versionné » en lui faisant lire `publication` à la place de `lecons.json`. */
function rejouer(publication) {
  const crochet = `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const lire = fs.readFileSync;
fs.readFileSync = (f, ...a) => {
  if (!String(f).endsWith('/data/lecons.json')) return lire(f, ...a);
  process.stderr.write('MODIFIE\\n');
  return ${JSON.stringify(JSON.stringify(publication))};
};
syncBuiltinESMExports();`;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // sinon le processus fils rend 0 même quand un de ses tests échoue
  const r = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(crochet)}`,
    '--test-name-pattern', 'le JSON versionné', CIBLE], { env, encoding: 'utf8' });
  assert.match(r.stderr, /MODIFIE/, 'lecons.json n’a pas été lu');
  return r;
}

test('L146 — le relevé publié le 04-01 passe', () => {
  const r = rejouer({ releve: '2027-01-04', lecons: [{ ...LECON, relu: empreinte(LECON) }] });
  assert.equal(r.status, 0, r.stdout);
});

test('L146 — témoin : un relevé du 04-01 jamais relu est toujours refusé', () => {
  assert.notEqual(rejouer({ releve: '2027-01-04', lecons: [LECON] }).status, 0);
});
