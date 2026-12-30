// L146 — la revue et le relevé reviennent : les tests du passage du 30-12 doivent rester verts quand le suivant
// est fait. Chaque cas simule ce passage, puis rejoue le test concerné tel quel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PAGES_REVUES, prochaineRevue } from '../src/lib/revue-contenu.mjs';
import { formatDay } from '../src/lib/format-date.mjs';
import { testedTools } from '../src/data/tools-tested.ts';

const fichier = (nom) => fileURLToPath(new URL(nom, import.meta.url));

/** Rejoue les tests de `cible` retenus par `motif`, les `crochets` chargés aussi dans leurs propres processus fils. */
function rejouer(cible, motif, ...crochets) {
  const NODE_OPTIONS = crochets.map((c) => `--import data:text/javascript,${encodeURIComponent(c)}`).join(' ');
  const env = { ...process.env, NODE_OPTIONS };
  delete env.NODE_TEST_CONTEXT; // sinon le processus fils rend 0 même quand un de ses tests échoue
  const r = spawnSync(process.execPath, ['--test-name-pattern', motif, fichier(cible)], { env, encoding: 'utf8' });
  assert.match(r.stdout, new RegExp(`^ok 1 - .*${motif}|^not ok 1 - .*${motif}`, 'm'), 'le test visé n’a pas été joué');
  return r;
}

/** L'étude de la revue due (et son relevé) existe : lue là où est celle du 30-12. */
function etudeFaite(date) {
  return `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const existe = fs.existsSync, lire = fs.readFileSync;
const faite = (f) => (f instanceof URL ? new URL(f.href.replace(${JSON.stringify(`revue-${date}`)}, 'revue-2026-12-30')) : f);
fs.existsSync = (f) => existe(faite(f));
fs.readFileSync = (f, ...a) => lire(faite(f), ...a);
syncBuiltinESMExports();`;
}

const UI_SDK = 'https://github.com/vercel-labs/ui';

/** Toutes les pages sont revues à la date due. */
function revueFaite(date) {
  const revues = new URL('../src/lib/revue-contenu.mjs', import.meta.url).href;
  const ajout = `\n;for (const p of Object.values(PAGES_REVUES)) p.derniereRevue = '${date}';`;
  return `import { registerHooks } from 'node:module';
registerHooks({ load(u, c, n) {
  const r = n(u, c);
  return u === ${JSON.stringify(revues)} ? { ...r, source: String(r.source) + ${JSON.stringify(ajout)} } : r;
} });`;
}

/**
 * Le relevé suivant est fait : push d'UI SDK du jour `push`, sur sa carte construite comme au catalogue, et
 * TanStack Start passé à une version ultérieure. Lit dist par les tests rejoués : build avant.
 */
function releveFait(push = '2027-01-20') {
  const catalogue = new URL('../src/data/tools-tested.ts', import.meta.url).href;
  const publie = formatDay(testedTools.find((t) => t.url === UI_SDK).lastPush);
  const ajout = `
;testedTools.find((t) => t.url === '${UI_SDK}').lastPush = '${push}';
const tanstack = testedTools.find((t) => t.id === 'tanstack-start');
tanstack.description = tanstack.description.replace(/v[0-9.]+ au [0-9-]{10}/, 'v1.171.0 au ${push}');`;
  return `import fs from 'node:fs';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
const lire = fs.readFileSync;
fs.readFileSync = (f, ...a) => {
  const r = lire(f, ...a);
  if (!/case-studies.index[.]html$/.test(String(f))) return r;
  return String(r).replace(/<article[^]*?<[/]article>/g, (c) => (c.includes('href="${UI_SDK}"')
    ? c.replace(${JSON.stringify(publie)}, ${JSON.stringify(formatDay(push))}) : c));
};
syncBuiltinESMExports();
registerHooks({ load(u, c, n) {
  const r = n(u, c);
  return u === ${JSON.stringify(catalogue)} ? { ...r, source: String(r.source) + ${JSON.stringify(ajout)} } : r;
} });`;
}

test('L146 — l’étude de la prochaine revue ajoutée, le témoin « sans étude » reste vert', () => {
  const due = prochaineRevue(PAGES_REVUES.theory.derniereRevue);
  const r = rejouer('./l146-etude-figee.test.mjs', 'témoin : une page revue sans étude', etudeFaite(due));
  assert.equal(r.status, 0, r.stdout);
});

test('L146 — le relevé suivant fait, la garde des cartes vercel-labs reste verte', () => {
  const r = rejouer('./l146-etude-figee.test.mjs', 'relevé suivant d’UI SDK', releveFait());
  assert.equal(r.status, 0, r.stdout);
});

test('L146 — le relevé suivant fait, la version essayée de TanStack Start reste reconnue', () => {
  const r = rejouer('./l146-valeurs-a-l-essai.test.mjs', 'TanStack Start', releveFait());
  assert.equal(r.status, 0, r.stdout);
});

// Le passage de janvier en entier : études publiées à l'échéance et UI SDK relevé la veille.
test('L146 — revue du jour dû publiée et UI SDK relevé le 28-01 : toutes les gardes de l’étude restent vertes', () => {
  const due = prochaineRevue(PAGES_REVUES.theory.derniereRevue);
  const r = rejouer('./l146-etude-figee.test.mjs', 'L1', etudeFaite(due), revueFaite(due), releveFait('2027-01-28'));
  assert.equal(r.status, 0, r.stdout);
});
