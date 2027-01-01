// L155 — docs/mesures/l155/porte.sh applique la règle du plan : trois passages, médiane sous 5 min ou chantier.
// Sources : résumé de node --test de docs/mesures/l153/l151-apres.txt (vraie sortie du 31-12, un test rouge) et durées de
// docs/mesures/l150/passages.txt : fin3, fin4, fin5 (278,9 ; 295,7 ; 340,5 s ; fin3 rouge), fin1 et fin2 (418,8 ; 390,9 s).
// Hors du cas « vrais codes », les codes de sortie sont fixés ici, et 300 s est la borne exacte de la règle, pas un relevé.
// L158 : plan vécu de .cadence/raf.yaml (l'état d'avant est le même sans sa dernière ligne) ; le fichier non suivi porte les
// relevés docs/mesures/l151/avant.txt puis apres.txt.
// L159 : le relevé déjà là qu'une mesure prolonge ou remplace est docs/mesures/l155/essai.txt (vraie sortie de porte.sh).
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

function jouer(t, { durees, resume = RESUME, codes = [0, 0, 0], pendant = '', nonSuivis = {}, copie = '', lancer = 'bash porte.sh' }) {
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
  const r = spawnSync('/bin/bash', ['-c', lancer], { cwd: racine, env: sansGit(), encoding: 'utf8' });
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
    ['frontend/a\\tb', "cat releve-apres > 'frontend/a\\tb';", REFUS], // tar lit « \\t » comme une tabulation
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

// Vécu (revue de L158) : « porte.sh > fichier neuf du dépôt » grossissait à chaque passage et faisait refuser la mesure.
const RELEVE = 'frontend/relevé [1].txt';
const garde = (redirection, fichier = RELEVE) => `bash porte.sh ${redirection}; c=$?; cat "${fichier}"; exit $c`;
const REDIRECTIONS = [
  { lancer: garde(`> "${RELEVE}"`) },
  { lancer: garde(`> "${RELEVE}" 2>&1`) },
  { lancer: `bash porte.sh 2> "${RELEVE}"`, pendant: `echo avis >> "${RELEVE}";` },
  { lancer: `set -o pipefail; bash porte.sh | tee "${RELEVE}"` },
  // tee n'ouvre son fichier qu'après le départ du script.
  { lancer: `set -o pipefail; bash porte.sh | (sleep 0.3; tee -a "${RELEVE}")`, nonSuivis: { [RELEVE]: lire('l155/essai.txt') } },
  { lancer: garde(`>> "${RELEVE}"`), nonSuivis: { [RELEVE]: lire('l155/essai.txt') } },
  { lancer: garde('> frontend/suivi', 'frontend/suivi') }, // relevé déjà commité, remplacé
];

test('la sortie de la mesure gardée dans le dépôt : elle reste valable, sans passer pour une modification', (t) => {
  for (const cas of REDIRECTIONS) {
    const r = jouer(t, { durees: DUREES, ...cas });
    const mesure = r.sortie.slice(r.sortie.lastIndexOf('date : '));
    assert.match(mesure, /^verdict : accepter la durée et clore$/m, cas.lancer);
    assert.match(mesure, /; commit [0-9a-f]+$/m, cas.lancer);
    assert.equal(r.code, 0, cas.lancer);
  }
});

test('la sortie gardée dans le dépôt ne cache pas un code changé, ajouté à côté ou commité', (t) => {
  for (const cas of REDIRECTIONS) {
    for (const change of ['touch "frontend/relevé 1.txt";', `date +%N >> cadence.yaml; git add cadence.yaml; git ${COMMIT};`]) {
      const r = jouer(t, { durees: DUREES, ...cas, pendant: change });
      assert.match(r.sortie, REFUS, `${cas.lancer} : ${change}`);
      assert.equal(r.code, 1);
    }
  }
});

test('un fichier du dépôt qui ne reçoit pas la sortie compte toujours comme du code', (t) => {
  const change = 'date +%N >> frontend/suivi;';
  // Sortie hors du dépôt, dans un dossier voisin au nom plus long.
  const dehors = jouer(t, { durees: DUREES, pendant: change, lancer: 'f="$PWD-releve"; bash porte.sh > "$f"; c=$?; cat "$f"; rm "$f"; exit $c' });
  assert.match(dehors.sortie, REFUS);
  // Filtre du dépôt, seulement lu par le programme au bout du tube.
  const filtre = jouer(t, {
    durees: DUREES, nonSuivis: { 'frontend/filtre.sh': 'cat\n' }, pendant: 'echo "# note" >> frontend/filtre.sh;',
    lancer: 'set -o pipefail; bash porte.sh | bash frontend/filtre.sh',
  });
  assert.match(filtre.sortie, REFUS);
  // Relecture de L159 : fichier de code ouvert en écriture par ce programme, mais qui ne reçoit pas la sortie.
  const tenu = jouer(t, { durees: DUREES, pendant: change, lancer: 'set -o pipefail; bash porte.sh | cat 9>> frontend/suivi' });
  assert.match(tenu.sortie, REFUS);
  // Sortie jetée : un autre programme branché sur /dev/null écrit dans le code.
  const jetee = jouer(t, {
    durees: DUREES, pendant: change, lancer: 'sleep 60 < /dev/null >> frontend/suivi & bash porte.sh > /dev/null; c=$?; kill $!; exit $c',
  });
  assert.equal(jetee.code, 1);
});

test('un commit du relevé en cours ne compte pas ; un commit annulé du fichier voisin compte', (t) => {
  const commettre = (nom) => `git add "${nom}"; git ${COMMIT};`;
  const lancer = garde(`> "${RELEVE}"`);
  const r = jouer(t, { durees: DUREES, lancer, pendant: commettre(RELEVE) });
  assert.match(r.commites.join(), /relev/);
  assert.match(r.sortie, /^verdict : accepter/m);
  const voisin = 'frontend/relevé 1.txt';
  const annule = `touch "${voisin}"; ${commettre(voisin)} git rm -q "${voisin}"; git ${COMMIT};`;
  assert.match(jouer(t, { durees: DUREES, lancer, pendant: annule }).sortie, REFUS);
});

// Relecture de L159 : le relevé déjà là était compté au départ, puis écarté une fois ouvert par tee ; la mesure était refusée.
test('tee ouvre très tard un relevé déjà là : la mesure vaut, un code changé compte toujours', (t) => {
  const nonSuivis = { [RELEVE]: lire('l155/essai.txt') };
  const lancer = `set -o pipefail; bash porte.sh | (sleep 1.5; tee "${RELEVE}")`;
  const attendre = 'sleep 0.7;'; // au premier passage, tee a ouvert son fichier
  assert.match(jouer(t, { durees: DUREES, nonSuivis, lancer, pendant: attendre }).sortie, /^verdict : accepter/m);
  assert.match(jouer(t, { durees: DUREES, nonSuivis, lancer, pendant: `${attendre} date +%N >> frontend/suivi;` }).sortie, REFUS);
});

test('un fichier suivi supprimé, ou renommé, pendant la mesure : non concluant', (t) => {
  for (const pendant of ['rm -f cadence.yaml;', '[ -e frontend/autre ] || git mv frontend/suivi frontend/autre;']) {
    assert.match(jouer(t, { durees: DUREES, pendant }).sortie, REFUS, pendant);
  }
});

test('le résumé du reporter « spec » (terminal) se lit comme celui de TAP', (t) => {
  assert.match(jouer(t, { durees: [278.9, 278.9, 278.9], resume: RESUME.replaceAll('# ', 'ℹ ') }).sortie, /^verdict : accepter/m);
});

// L160 : la mesure réelle du 01-01-2027, docs/mesures/l160/porte.txt (vraie sortie de porte.sh sur dark-blue).
const RAPPORT = lire('l160/rapport.md');
const PASSAGE = /^passage (\d) : ([\d,]+) s ; code (\d+) ; sautés (\S+) ; charge ([\d. ]+) -> ([\d. ]+)$/;
const passages = (texte) => texte.split(/\r?\n/).flatMap((ligne) => {
  const m = ligne.match(PASSAGE);
  return m ? [{ n: m[1], s: Number(m[2].replace(',', '.')), code: m[3], sautes: m[4], avant: m[5], apres: m[6] }] : [];
});
const enMinutes = (s) => `${Math.floor(Math.round(s) / 60)} min ${String(Math.round(s) % 60).padStart(2, '0')}`;

test('mesure réelle : porte.sh, rejoué sur ses durées et ses codes, redonne sa médiane et son verdict', (t) => {
  const releve = lire('l160/porte.txt');
  const lus = passages(releve);
  assert.deepEqual(passages(releve.replaceAll('\n', '\r\n')), lus);
  assert.deepEqual(lus.map((p) => [p.n, p.code, p.sautes]), [['1', '0', '1'], ['2', '0', '1'], ['3', '0', '1']]);
  const fin = (texte) => texte.slice(texte.indexOf('médiane : ')).trim();
  assert.equal(fin(jouer(t, { durees: lus.map((p) => p.s), codes: lus.map((p) => p.code) }).sortie), fin(releve));
});

test('le rapport de la mesure réelle reprend chaque durée avec sa charge, et la médiane', () => {
  const lus = passages(lire('l160/porte.txt'));
  const virgule = (texte) => texte.replaceAll('.', ',').replaceAll(' ', ' ; ');
  for (const p of lus) {
    const ligne = `| ${p.n} | ${p.s.toFixed(1).replace('.', ',')} s (${enMinutes(p.s)}) | ${virgule(p.avant)} | ${virgule(p.apres)} |`;
    assert.ok(RAPPORT.includes(ligne), ligne);
  }
  const mediane = lus.map((p) => p.s).sort((a, b) => a - b)[1];
  assert.ok(RAPPORT.includes(`**Médiane : ${mediane.toFixed(1).replace('.', ',')} s, soit ${enMinutes(mediane)}`));
});

// Vécu (relecture puis revue de L160) : trois textes se contredisaient, puis une phrase de même sens faisait rougir la porte.
test('CLAUDE.md et le rapport de L155 portent le même champ « lanceurs-porte » que porte.sh', () => {
  const claude = readFileSync(new URL('../../CLAUDE.md', import.meta.url), 'utf8');
  memesLanceurs(lire('l155/porte.sh'), { 'CLAUDE.md': claude, 'docs/mesures/l155/rapport.md': lire('l155/rapport.md') });
});

// Seul ce champ fixe (un commentaire, seul sur sa ligne) est comparé : le sens des phrases autour se relit à la main.
function lignes(texte, debut) {
  return texte.split(/\r?\n/).filter((l) => l.startsWith(debut));
}
function memesLanceurs(porte, pages) {
  const source = lignes(porte, '# lanceurs-porte : ');
  assert.equal(source.length, 1, `docs/mesures/l155/porte.sh : une seule ligne « # lanceurs-porte : … » attendue, ${source.length} lue(s)`);
  const attendue = `<!-- ${source[0].slice(2)} -->`;
  for (const [nom, texte] of Object.entries(pages)) {
    assert.deepEqual(lignes(texte, '<!-- lanceurs-porte'), [attendue], `${nom} : écrire une seule fois, seule sur sa ligne : ${attendue}`);
  }
}

// Phrases : CLAUDE.md de L160, puis celle de la revue de L160 (défaut 1), puis une autre de même sens.
test('« qui peut lancer » : la phrase se reformule, la règle change partout ; un champ différent, doublé ou perdu rougit', () => {
  const porte = lire('l155/porte.sh');
  const essai = (claude, source = porte) => () => memesLanceurs(source, { 'CLAUDE.md': claude });
  const [ligne] = lignes(porte, '# lanceurs-porte : ');
  const champ = `<!-- ${ligne.slice(2)} -->`;
  for (const phrase of [
    "le lead, ou un lot dont c'est la demande", "par le lead ou par un lot dont c'est la demande", 'réservé au lead et au lot qui le demande',
  ]) {
    const claude = `Remesurer (${phrase}) :\n\`bash docs/mesures/l155/porte.sh\`.\n${champ}\n`;
    assert.doesNotThrow(essai(claude), phrase);
    assert.doesNotThrow(essai(claude.replaceAll('\n', '\r\n'), porte.replaceAll('\n', '\r\n')), `${phrase}, en CRLF`);
  }
  // Relecture de L161 : la règle changée dans tous les fichiers à la fois reste verte.
  const autre = (texte) => texte.replace('lanceurs-porte : ', 'lanceurs-porte : autre, ');
  assert.doesNotThrow(essai(autre(champ), autre(porte)));
  const conseil = { message: new RegExp(`^CLAUDE.md : .* : ${champ}`) };
  assert.throws(essai(autre(champ)), conseil);
  assert.throws(essai(`${champ}\n${champ}\n`), conseil);
  assert.throws(essai("Remesurer (le lead, ou un lot dont c'est la demande)\n"), conseil);
  assert.throws(essai(`La ligne \`${champ}\` est citée en code.\n`), conseil);
  // Relecture de L161 : la ligne de porte.sh recopiée telle quelle ferait un titre Markdown ; et c'est porte.sh qui est nommé
  // quand c'est lui qui a perdu ou doublé son champ.
  assert.throws(essai(`${ligne}\n`), conseil);
  assert.throws(essai(champ, porte.replace(ligne, '#')), /porte\.sh : .* 0 lue/);
  assert.throws(essai(champ, `${porte}${ligne}\n`), /porte\.sh : .* 2 lue/);
});
