// L155 — docs/mesures/l155/porte.sh applique la règle du plan : trois passages, médiane sous 5 min ou chantier.
// Sources : résumé de node --test de docs/mesures/l153/l151-apres.txt (vraie sortie du 31-12, un test rouge) et durées de
// docs/mesures/l150/passages.txt : fin3, fin4, fin5 (278,9 ; 295,7 ; 340,5 s ; fin3 rouge), fin1 et fin2 (418,8 ; 390,9 s).
// Hors du cas « vrais codes », les codes de sortie sont fixés ici, et 300 s est la borne exacte de la règle, pas un relevé.
// L158 : plan vécu de .cadence/raf.yaml (l'état d'avant est le même sans sa dernière ligne) ; le fichier non suivi porte les
// relevés docs/mesures/l151/avant.txt puis apres.txt.
// Le build et la suite sont remplacés par un faux avec-node.sh ; l'horloge avance d'autant, sans attendre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const lire = (chemin) => readFileSync(new URL(`../../docs/mesures/${chemin}`, import.meta.url), 'utf8');
const RESUME = lire('l153/l151-apres.txt').split('\n').filter((l) => /^# (tests|pass|fail|cancelled|skipped) \d+$/.test(l)).join('\n');
// Bash recalcule EPOCHREALTIME à chaque lecture : la copie jouée lit un fichier d'horloge à la place.
const HORLOGE = /^maintenant\(\) .*$/m;

const PLAN = readFileSync(new URL('../../.cadence/raf.yaml', import.meta.url), 'utf8');
const PLAN_AVANT = PLAN.trimEnd().split('\n').slice(0, -1).join('\n');

const COMMIT = '-c user.name=essai -c user.email=essai@example.invalid -c commit.gpgsign=false commit -q --allow-empty -m essai';
// Sans les variables GIT_* héritées : elles feraient viser le dépôt de l'appelant.
const sansGit = () => Object.fromEntries(Object.entries(process.env).filter(([nom]) => !nom.startsWith('GIT_')));
const git = (cwd, args) => {
  const r = spawnSync('/bin/bash', ['-c', `git ${args}`], { cwd, env: sansGit(), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};

function jouer(t, { durees, resume = RESUME, codes = [0, 0, 0], pendant = '', nonSuivis = {}, copie = '' }) {
  const racine = mkdtempSync(join(tmpdir(), 'l155-'));
  t.after(() => rmSync(racine, { recursive: true, force: true }));
  for (const d of ['frontend', 'scripts', '.cadence']) mkdirSync(join(racine, d));
  const ecrire = (nom, texte) => writeFileSync(join(racine, nom), texte);
  ecrire('horloge', '0');
  ecrire('durees', `${durees.map((s) => Math.round(s * 1e6)).join('\n')}\n`);
  ecrire('codes', `${codes.join('\n')}\n`);
  ecrire('resume', `${resume}\n`);
  ecrire('scripts/avec-node.sh', `#!/usr/bin/env bash
cd "${racine}"
case "$*" in
  "node --version") echo v22.23.5 ;;
  "npx astro build") echo build >> appels ;;
  "npm test") echo test >> appels; ${pendant} n=$(grep -c test appels)
    echo $(($(cat horloge) + $(sed -n "\${n}p" durees))) > horloge; cat resume; exit "$(sed -n "\${n}p" codes)" ;;
  *) exit 9 ;;
esac
`);
  chmodSync(join(racine, 'scripts/avec-node.sh'), 0o755);
  const source = lire('l155/porte.sh');
  assert.match(source, HORLOGE);
  ecrire('porte.sh', source.replace(HORLOGE, 'maintenant() { cat horloge; }'));
  ecrire('frontend/suivi', 'départ');
  ecrire('cadence.yaml', 'départ');
  ecrire('.cadence/raf.yaml', PLAN_AVANT);
  ecrire('plan', PLAN);
  ecrire('releve-apres', lire('l151/apres.txt'));
  ecrire('.gitignore', '/*\n!/frontend\n!/.cadence\n!/cadence.yaml\n'); // les fichiers du faux lanceur ne comptent pas comme des modifications
  git(racine, 'init -q');
  git(racine, 'add frontend .cadence cadence.yaml');
  git(racine, COMMIT);
  for (const [nom, texte] of Object.entries(nonSuivis)) ecrire(nom, texte);
  if (copie) git(racine, `worktree add -q ${copie}`);
  const r = spawnSync('/bin/bash', ['porte.sh'], { cwd: racine, env: sansGit(), encoding: 'utf8' });
  const commites = git(racine, 'log -3 --format= --name-only').trim().split('\n'); // au plus un commit par passage
  return { commites, code: r.status, sortie: r.stdout + r.stderr, appels: readFileSync(join(racine, 'appels'), 'utf8') };
}

test('médiane sous 5 min malgré un passage plus long : accepter la durée', (t) => {
  const r = jouer(t, { durees: [340.5, 278.9, 295.7] });
  assert.match(r.sortie, /^médiane : 295,7 s\nverdict : accepter la durée et clore$/m);
  assert.equal(r.code, 0);
  assert.equal(r.appels, 'build\ntest\n'.repeat(3));
});

test('médiane à 5 min ou plus : ouvrir le chantier', (t) => {
  for (const durees of [[418.8, 390.9, 278.9], [300, 300, 278.9]]) {
    assert.match(jouer(t, { durees }).sortie, /^verdict : ouvrir le chantier fusion, lecture de fichier et largeurs$/m);
  }
});

test('un passage rouge, des tests sautés en plus ou un résumé illisible : non concluant', (t) => {
  const durees = [278.9, 278.9, 278.9];
  const plus = RESUME.replace('# skipped 1', '# skipped 12');
  for (const cas of [{ codes: [0, 1, 0] }, { resume: plus }, { resume: '' }]) {
    const r = jouer(t, { durees, ...cas });
    assert.match(r.sortie, /^verdict : non concluant/m);
    assert.equal(r.code, 1);
  }
});

test('vrais codes de fin3, fin4 et fin5 (un rouge, deux verts) : non concluant, durées affichées', (t) => {
  const r = jouer(t, { durees: [278.9, 295.7, 340.5], codes: [1, 0, 0] });
  assert.match(r.sortie, /^passage 1 : 278,9 s ; code 1 ;/m);
  assert.match(r.sortie, /^verdict : non concluant/m);
});

// Vécu (relecture de L155) : seul HEAD était comparé, un fichier modifié pendant la mesure passait.
test('un fichier suivi modifié ou un fichier ajouté pendant la mesure : non concluant', (t) => {
  for (const pendant of ['date +%N >> frontend/suivi;', 'touch frontend/ajoute;']) {
    const r = jouer(t, { durees: [278.9, 278.9, 278.9], pendant });
    assert.match(r.sortie, /^verdict : non concluant, le code a changé pendant la mesure$/m);
  }
});

// Vécu (relecture de L155) : avec GIT_DIR hérité (hook git), le test commitait dans le dépôt de l'appelant.
test('GIT_DIR hérité : le dépôt visé ne reçoit aucun commit', (t) => {
  const temoin = mkdtempSync(join(tmpdir(), 'l155-temoin-'));
  t.after(() => rmSync(temoin, { recursive: true, force: true }));
  git(temoin, 'init -q');
  git(temoin, COMMIT);
  const avant = process.env.GIT_DIR;
  process.env.GIT_DIR = join(temoin, '.git');
  try {
    assert.match(jouer(t, { durees: [278.9, 278.9, 278.9] }).sortie, /^verdict : accepter/m);
  } finally {
    if (avant === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = avant;
  }
  assert.equal(git(temoin, 'rev-list --count HEAD').trim(), '1');
});

const DUREES = [278.9, 278.9, 278.9];
const REFUS = /^verdict : non concluant, le code a changé pendant la mesure$/m;
const PLAN_CHANGE = 'cat plan > .cadence/raf.yaml; git add .cadence;';

// Vécu (revue de L155) : main reçoit des commits de plan pendant la mesure, ils la faisaient refuser.
test('un commit de plan seul pendant la mesure : elle reste valable', (t) => {
  const r = jouer(t, { durees: DUREES, pendant: `${PLAN_CHANGE} git ${COMMIT};` });
  assert.deepEqual(r.commites, ['.cadence/raf.yaml']);
  assert.match(r.sortie, /^verdict : accepter la durée et clore$/m);
  assert.equal(r.code, 0);
});

test('un commit de code pendant la mesure, seul ou avec le plan : non concluant', (t) => {
  for (const debut of ['', PLAN_CHANGE]) {
    for (const fichier of ['frontend/suivi', 'cadence.yaml']) {
      const r = jouer(t, { durees: DUREES, pendant: `${debut} date +%N >> ${fichier}; git add ${fichier}; git ${COMMIT};` });
      assert.ok(r.commites.includes(fichier));
      assert.match(r.sortie, REFUS);
      assert.equal(r.code, 1);
    }
  }
});

// Vécu (second avis de la revue de L155) : seul le nom d'un fichier non suivi était lu, pas son contenu.
test('un fichier non suivi présent au départ : changé, non concluant ; même contenu, ou sous .cadence, la mesure vaut', (t) => {
  const avant = lire('l151/avant.txt');
  for (const [nom, pendant, attendu] of [
    ['frontend/avec espace', 'cat releve-apres > "frontend/avec espace";', REFUS],
    ['frontend/ajoute', 'rm -f frontend/ajoute;', REFUS],
    ['frontend/ajoute', 'touch -d 2026-12-30 frontend/ajoute;', /^verdict : accepter/m],
    ['.cadence/ajoute', 'cat releve-apres > .cadence/ajoute;', /^verdict : accepter/m],
  ]) {
    assert.match(jouer(t, { durees: DUREES, pendant, nonSuivis: { [nom]: avant } }).sortie, attendu, `${nom} : ${pendant}`);
  }
});

// Relecture de L158 : le code revient à l'identique, mais un passage a pu tourner sur l'autre ; un commit de code compte toujours.
test('un commit de code annulé dans le même passage, ou qui enregistre un fichier déjà modifié : non concluant', (t) => {
  const aller = `date +%N >> frontend/suivi; git add frontend; git ${COMMIT}; git show HEAD~1:frontend/suivi > frontend/suivi; git add frontend; git ${COMMIT};`;
  assert.match(jouer(t, { durees: DUREES, pendant: aller }).sortie, REFUS);
  const r = jouer(t, { durees: DUREES, nonSuivis: { 'frontend/suivi': 'modifié avant' }, pendant: `git add frontend; git ${COMMIT};` });
  assert.match(r.sortie, REFUS);
});

// Relecture de L158 : une copie de travail d'agent dans le dépôt n'est pas le code mesuré.
test('une copie de travail imbriquée qui change pendant la mesure : elle reste valable', (t) => {
  const r = jouer(t, { durees: DUREES, copie: 'frontend/copie', pendant: 'date +%N >> frontend/copie/frontend/suivi;' });
  assert.match(r.sortie, /^verdict : accepter/m);
});

test('le résumé du reporter « spec » (terminal) se lit comme celui de TAP', (t) => {
  assert.match(jouer(t, { durees: [278.9, 278.9, 278.9], resume: RESUME.replaceAll('# ', 'ℹ ') }).sortie, /^verdict : accepter/m);
});
