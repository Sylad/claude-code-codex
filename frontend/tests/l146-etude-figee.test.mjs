// L146 — l'étude d'une revue est une archive datée : ce qui change sur le site après elle ne doit pas la faire
// refuser. Chaque cas modifie les données au chargement, puis rejoue `l146-etude-revue.test.mjs` tel quel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CIBLE = fileURLToPath(new URL('./l146-etude-revue.test.mjs', import.meta.url));

/** Rejoue un test (celui de l'étude par défaut) avec `ajout` collé à la fin du module `src<module>`, chargé d'avance. */
function rejouer(module, ajout, cible = CIBLE, options = []) {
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
  const r = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(crochet)}`, ...options, cible],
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

// Une date qu'aucune revue n'atteindra : celle de la revue due finira par avoir son étude.
const SANS_ETUDE = '9999-12-31';

test('L146 — témoin : une page revue sans étude est toujours refusée', () => {
  const r = rejouer('/lib/revue-contenu.mjs', `PAGES_REVUES.theory.derniereRevue = '${SANS_ETUDE}'`);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout, new RegExp(`étude du ${SANS_ETUDE} absente`));
});

// La même faute hors de l'étude : la garde du dépôt partagé n'admettait que la seule fiche du jour de la revue.
const VERDICTS = fileURLToPath(new URL('./l126-verdicts.test.mjs', import.meta.url));

/** Ajoute au catalogue un second plugin qui nomme le dépôt partagé, puis rejoue sa garde. */
function secondPlugin(url) {
  const r = rejouer('/data/tools-tested.ts',
    `testedTools.push({ ...testedTools.find((t) => t.id === 'claude-code-setup'), id: 'security-guidance', name: 'Security Guidance', url: '${url}' })`,
    VERDICTS, ['--test-name-pattern', 'dépôt partagé']);
  assert.match(r.stdout, /dépôt partagé/, 'la garde n’a pas été jouée');
  return r;
}

test('L126 — un second plugin du dépôt partagé peut le nommer', () => {
  const r = secondPlugin('https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance');
  assert.equal(r.status, 0, r.stdout);
});

test('L126 — témoin : nommer un dépôt qui ne contient pas l’outil est toujours refusé', () => {
  assert.notEqual(secondPlugin('https://github.com/anthropics/autre-depot').status, 0);
});

// Même faute sur la page : la date du dernier push attendue sur les cartes était écrite en dur. Ici un relevé
// suivant d'UI SDK : la date avance dans le catalogue et sur sa carte construite, à partir de celle que les deux
// disent aujourd'hui, quelle qu'elle soit. Lit dist : build avant.
const CARTES = fileURLToPath(new URL('./l122-outils-vercel-labs.e2e.test.mjs', import.meta.url));
const RELEVE_SUIVANT = `
const ui = testedTools.find((t) => t.url === 'https://github.com/vercel-labs/ui');
const long = (jour) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })
  .format(new Date(jour)).replace(/^1 /, '1er ');
const publie = long(ui.lastPush);
ui.lastPush = '2999-03-15';
const fs = process.getBuiltinModule('node:fs');
const lire = fs.readFileSync;
fs.readFileSync = (f, ...a) => {
  const r = lire(f, ...a);
  if (!/case-studies.index[.]html$/.test(String(f))) return r;
  return String(r).replace(/<article[^]*?<[/]article>/g, (c) => (c.includes('href="https://github.com/vercel-labs/ui"')
    ? c.replace(/\\s/g, ' ').replace(publie, long(ui.lastPush)) : c));
};
process.getBuiltinModule('node:module').syncBuiltinESMExports()`;

test('L122 — le relevé suivant d’UI SDK passe quand la carte et le catalogue s’accordent', () => {
  const r = rejouer('/data/tools-tested.ts', RELEVE_SUIVANT, CARTES);
  assert.equal(r.status, 0, r.stdout);
});
