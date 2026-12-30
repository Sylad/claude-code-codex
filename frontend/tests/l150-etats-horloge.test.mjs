// L150 (revue du 30-12, défaut majeur) — `l150-navigateur-partage.e2e` se rejoue dans les DEUX états documentés de
// l'horloge des tests (README, « Revue du contenu » : `CCC_ETAT_REVUE='en retard'`). Vécu : son second test
// attendait le jour « à jour » en dur et rougissait en mode « en retard » (au sha 787db41 : 2027-02-03 reçu, 2026-11-22 attendu).
// Sans Chromium : les vrais tests du fichier, la vraie horloge (`lib/horloge.mjs`), un navigateur de remplacement
// (`lib/faux-navigateur.mjs`). États : les clés d'ETATS_REVUE (tirées de PAGES_REVUES, `src/lib/revue-contenu.mjs`),
// pas une liste recopiée : un état ajouté est rejoué sans toucher à ce fichier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { ETATS_REVUE } from './lib/horloge.mjs';
import { setupBrowser } from './lib/faux-navigateur.mjs';

const url = (f) => new URL(f, import.meta.url).href;
/** `sansHorloge` : la panne exprès, des pages qui naissent sans l'horloge des tests. */
const script = (sansHorloge) => `
import { mock } from 'node:test';
import * as faux from ${JSON.stringify(url('./lib/faux-navigateur.mjs'))};
const setupBrowser = (t) => faux.setupBrowser(t${sansHorloge ? ', { fixer: (b) => b }' : ''});
mock.module(${JSON.stringify(url('./lib/e2e-dist.mjs'))}, { namedExports: { setupBrowser } });
await import(${JSON.stringify(url('./l150-navigateur-partage.e2e.test.mjs'))});
`;

/**
 * Rejoue dans l'état donné les deux tests du fichier qui lisent l'horloge et le stockage (le troisième, sur deux
 * tests en même temps, ne lit pas l'horloge : il reste au vrai navigateur) ; rend la sortie de node.
 */
function rejouer(etat, { sansHorloge = false, motif = '^(premier|second) test', sauf } = {}) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // sinon le node lancé se croit sous-processus de la porte et change de rapporteur
  delete env.CCC_ETAT_REVUE;
  if (etat) env.CCC_ETAT_REVUE = etat;
  const r = spawnSync(process.execPath, [
    '--experimental-test-module-mocks', '--no-warnings', '--test-reporter=tap',
    `--test-name-pattern=${motif}`, ...(sauf ? [`--test-skip-pattern=${sauf}`] : []), '--input-type=module', '-e', script(sansHorloge),
  ], { env, encoding: 'utf8' });
  return `${r.stdout}\n${r.stderr}`;
}

const ETATS = [undefined, ...Object.keys(ETATS_REVUE)];
for (const etat of ETATS) {
  const nom = etat ? `« ${etat} »` : 'absent';
  test(`CCC_ETAT_REVUE ${nom} : les deux tests de l'horloge partagée passent`, () => {
    const sortie = rejouer(etat);
    assert.match(sortie, /^# pass 2$/m, sortie);
    assert.match(sortie, /^# fail 0$/m, sortie);
    assert.match(sortie, /^# skipped 0$/m, sortie);
  });
}

// L152 (revue de L150, défaut 2) : un test choisi seul par son nom, pour un diagnostic, ne rougit que sur une panne.
// Vécu : le second, lancé seul, échouait sur « le premier test n'a pas tourné ».
const SEULS = { premier: ['premier test', '^premier test'], second: ['second', 'second test', '^second test : même serveur, rien du premier$'] };
for (const [nom, motifs] of Object.entries(SEULS)) {
  test(`${nom} test lancé seul par son nom : vert dans chaque état, rouge sans l'horloge des tests`, () => {
    for (const motif of motifs) {
      for (const etat of ETATS) {
        const sortie = rejouer(etat, { motif });
        assert.match(sortie, new RegExp(`^ok 1 - ${nom} test (?!.*# SKIP)`, 'm'), `${motif}, état ${etat}\n${sortie}`);
        assert.match(sortie, /^# fail 0$/m, sortie);
        assert.match(sortie, /^1\.\.1$/m, `un seul test choisi\n${sortie}`);
      }
      assert.match(rejouer(undefined, { motif, sansHorloge: true }), new RegExp(`^not ok 1 - ${nom} test `, 'm'), motif);
    }
  });
}

test('second test isolé en écartant le premier (--test-skip-pattern) : vert aussi', () => {
  const sortie = rejouer(undefined, { motif: 'second', sauf: 'premier test' });
  assert.match(sortie, /^ok 1 - second test (?!.*# SKIP)/m, sortie);
  assert.match(sortie, /^# fail 0$/m, sortie);
});

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const jourDe = (page) => page.evaluate(() => new Date().toISOString().slice(0, 10));

test('panne exprès : des pages sans l\'horloge des tests font rougir chaque état, même un jour de revue', () => {
  for (const etat of ETATS) assert.match(rejouer(etat, { sansHorloge: true }), /^# fail 2$/m, `état ${etat}`);
});

test('faux navigateur : une page sans horloge ne vit à aucun jour de test ni au jour réel', async (t) => {
  const { browser } = await setupBrowser(t, { fixer: (b) => b });
  const page = await browser.newPage();
  await page.goto('');
  const jour = await jourDe(page);
  assert.ok(![...Object.values(ETATS_REVUE).map(iso), iso(Date.now())].includes(jour), jour);
});

test('faux navigateur : les globales de Node sont remises après chaque appel, même si la fonction lève', async (t) => {
  const GLOBALES = ['Date', 'localStorage', 'document'];
  const releve = () => GLOBALES.map((g) => Object.getOwnPropertyDescriptor(globalThis, g));
  const avant = releve();
  const { browser } = await setupBrowser(t);
  const page = await (await browser.newContext({ horloge: ETATS_REVUE['en retard'] })).newPage();
  await page.goto('');
  assert.deepEqual(releve(), avant, 'après goto');
  assert.equal(await jourDe(page), iso(ETATS_REVUE['en retard']));
  assert.deepEqual(releve(), avant, 'après evaluate');
  await assert.rejects(page.evaluate(() => { throw new Error('panne'); }), /panne/);
  assert.deepEqual(releve(), avant, 'après une fonction qui lève');
  assert.equal(iso(Date.now()), iso(new Date()), 'le jour de Node');
});

test('les états sont des jours tous différents, et un état inconnu est refusé', () => {
  const jours = Object.values(ETATS_REVUE).map(iso);
  assert.ok(jours.length >= 2, `${jours.length} état(s)`);
  assert.equal(new Set(jours).size, jours.length, jours.join(', '));
  assert.match(rejouer('demain'), /CCC_ETAT_REVUE : « demain » inconnu/);
});
