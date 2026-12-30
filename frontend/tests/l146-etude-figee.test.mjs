// L146 — l'étude d'une revue est une archive datée : ce qui change sur le site après elle ne doit pas la faire
// refuser. Chaque cas modifie les données au chargement, puis rejoue `l146-etude-revue.test.mjs` tel quel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CIBLE = fileURLToPath(new URL('./l146-etude-revue.test.mjs', import.meta.url));

/** Rejoue le test de l'étude avec `ajout` collé à la fin du module `src<module>`, chargé d'avance. */
function rejouer(module, ajout) {
  const adresse = new URL(`../src${module}`, import.meta.url).href;
  const crochet = `import { registerHooks } from 'node:module';
registerHooks({ load(u, c, n) {
  const r = n(u, c);
  if (u !== ${JSON.stringify(adresse)}) return r;
  process.stderr.write('MODIFIE\\n');
  return { ...r, source: String(r.source) + ${JSON.stringify(`\n;${ajout};`)} };
} });
await import(${JSON.stringify(adresse)});`;
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // sinon le processus fils rend 0 même quand un de ses tests échoue
  const r = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(crochet)}`, CIBLE],
    { env, encoding: 'utf8' });
  assert.match(r.stderr, /MODIFIE/, `${module} n’a pas été modifié`);
  return r;
}

const APRES = {
  'une source Learning ajoutée': ['/data/learning.ts',
    "learningEntries.push({ ...learningEntries[0], name: 'Source de janvier' })"],
  'une source Learning renommée': ['/data/learning.ts', "learningEntries[0].name = 'Anthropic — actualités'"],
  'la source Anthropic Research publiée après la revue': ['/data/learning.ts',
    "learningEntries.push({ ...learningEntries[0], id: 'anthropic-research', name: 'Anthropic Research', url: 'https://www.anthropic.com/research' })"],
  'une actualité ajoutée avec une date antérieure à la revue': ['/data/veille-ecosysteme.mjs',
    "actualites.push({ ...actualites[0], date: '2026-11-20', titre: 'Kodza passé au banc' })"],
  'une actualité relue, renommée depuis': ['/data/veille-ecosysteme.mjs',
    "actualites.find((a) => a.date === '2026-11-15').titre = 'Titre clarifié'"],
  'la page Théorie renommée': ['/lib/revue-contenu.mjs', "PAGES_REVUES.theory.titre = 'Théorie de Claude Code'"],
};

for (const [cas, [module, ajout]] of Object.entries(APRES)) {
  test(`L146 — l’étude du 30-12 reste acceptée : ${cas}`, () => {
    const r = rejouer(module, ajout);
    assert.equal(r.status, 0, r.stdout);
  });
}

test('L146 — témoin : une page revue sans étude est toujours refusée', () => {
  const r = rejouer('/lib/revue-contenu.mjs', "PAGES_REVUES.theory.derniereRevue = '2027-01-29'");
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, /étude du 2027-01-29 absente/);
});
