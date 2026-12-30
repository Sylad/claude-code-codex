// L142 — leçons publiques : lecture de la source, refus, fenêtre de 30 jours, commande du lundi.
// Données : tests/donnees/lecons-publiques.jsonl, copie versionnée de la vraie source du lead (30-12-2026) ;
// chaque cas refusé part d'une de ses lignes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lier, problemesPrives, problemesReleve, produire } from '../src/lib/lecons.mjs';

const chemin = (r) => fileURLToPath(new URL(r, import.meta.url));
const COPIE = chemin('./donnees/lecons-publiques.jsonl');
const SCRIPT = chemin('../scripts/lecons.mjs');
const SOURCE = readFileSync(COPIE, 'utf8');
const REELLES = SOURCE.trim().split('\n').map((l) => JSON.parse(l));
const JOUR = '2026-12-30';
const avec = (champs) => JSON.stringify({ ...REELLES[0], ...champs });

test('les quatre leçons réelles sont publiées, champs intacts, dans l’ordre du fichier', () => {
  assert.deepEqual(produire(SOURCE, JOUR), { releve: JOUR, lecons: REELLES });
});

test('tri par date décroissante ; fenêtre de 30 jours, jour du relevé compris', () => {
  const source = ['2026-11-30', '2026-12-01', '2026-12-29', '2026-12-30'].map((date) => avec({ date })).join('\n');
  assert.deepEqual(produire(source, JOUR).lecons.map((l) => l.date), ['2026-12-30', '2026-12-29', '2026-12-01']);
});

test('ligne incomplète, champ inconnu, date fausse ou future, JSON illisible : refus avec le numéro de ligne', () => {
  for (const champ of Object.keys(REELLES[0])) {
    assert.throws(() => produire(`${SOURCE}${avec({ [champ]: undefined })}`, JOUR), new RegExp(`ligne 5 : champ « ${champ} » manquant`));
  }
  const cas = [
    [avec({ chiffre: '  ' }), /ligne 5 : champ « chiffre » vide/],
    [avec({ chiffre: 6 }), /ligne 5 : champ « chiffre » vide ou qui n'est pas un texte/],
    [avec({ client: 'x' }), /ligne 5 : champ inconnu « client »/],
    [avec({ date: '2026-02-30' }), /ligne 5 : date « 2026-02-30 » invalide/],
    [avec({ date: '30/12/2026' }), /ligne 5 : date « 30\/12\/2026 » invalide/],
    [avec({ date: '2026-12-31' }), /ligne 5 : date « 2026-12-31 » après le jour du relevé/],
    ['{"date":', /ligne 5 : JSON illisible/],
    ['[]', /ligne 5 : pas un objet JSON/],
  ];
  for (const [ligne, attendu] of cas) assert.throws(() => produire(`${SOURCE}${ligne}`, JOUR), attendu);
  assert.throws(() => produire('\n', JOUR), /aucune leçon/);
});

test('ligne privée refusée : chemin, nom propre hors outils, motifs du Livre de bord', () => {
  const prives = [
    ['lire /home/sylad/notes.md', 'chemin privé'], ['lire /srv/dev/projets', 'chemin privé'],
    ['lire file:///srv/dev/projets/x', 'chemin privé'], ['source:/srv/dev/projets/x', 'chemin privé'], ['lire /srv', 'chemin privé'],
    ['lire /données/projet', 'chemin privé'], ['lire c:\\projets\\x', 'chemin privé'],
    ['M. Dupont a bloqué la livraison', 'nom propre « Dupont »'], ['J. Dupont a validé', 'nom propre « Dupont »'], ['vu avec Dr. Dupont', 'nom propre « Dupont »'],
    ['la livraison de Dupont a échoué', 'nom propre « Dupont »'], ["l'équipe d'Élodie attendait", 'nom propre « Élodie »'],
    ['un lot pour ACME', 'nom propre « ACME »'], ['vu sur mini-blue', 'texte privé'], ['écrire à a.b@exemple.fr', 'texte privé'],
  ];
  for (const [mecanisme, attendu] of prives) {
    assert.throws(() => produire(`${SOURCE}${avec({ mecanisme })}`, JOUR), (e) => e.message.startsWith('ligne 5 : champ « mecanisme »') && e.message.includes(attendu), mecanisme);
  }
  for (const permis of ['un hook PreToolUse de Claude Code', 'lancer /clear, puis lire src/lib/x.mjs', 'Fermer. Puis relancer', 'Fermer la CI. Puis relancer', 'lire ../src/lib/x.mjs et/ou ./docs/x.md', 'voir https://github.com/anthropics/skills']) {
    assert.deepEqual(problemesPrives(permis), [], permis);
  }
});

test('commande : une leçon ajoutée apparaît au passage suivant ; une ligne privée laisse la sortie intacte', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lecons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [source, sortie] = [join(dir, 'lecons-publiques.jsonl'), join(dir, 'lecons.json')];
  const passe = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  const lundi = () => passe(source, '--jour', '2027-01-04', '--sortie', sortie);

  writeFileSync(source, SOURCE);
  assert.equal(lundi().status, 0);
  assert.equal(JSON.parse(readFileSync(sortie, 'utf8')).lecons.length, 4);

  const ajoutee = avec({ date: '2027-01-02', regle: 'Une règle ajoutée' });
  writeFileSync(source, `${SOURCE}${ajoutee}\n`);
  assert.equal(lundi().status, 0);
  const apres = readFileSync(sortie, 'utf8');
  assert.deepEqual(JSON.parse(apres).lecons[0], JSON.parse(ajoutee));

  writeFileSync(source, `${SOURCE}${avec({ quand: 'lire /home/sylad/x' })}\n`);
  const refus = lundi();
  assert.equal(refus.status, 1);
  assert.match(refus.stderr, /rien n'est écrit[\s\S]*ligne 5 : champ « quand » : chemin privé/);
  assert.equal(readFileSync(sortie, 'utf8'), apres);
  assert.deepEqual(readdirSync(dir).sort(), ['lecons-publiques.jsonl', 'lecons.json']);

  assert.match(passe().stderr, /Usage : /);
  assert.match(passe(source, '--jour', 'lundi').stderr, /--jour « lundi » invalide/);
  assert.equal(passe(join(dir, 'absent.jsonl'), '--sortie', join(dir, 'x.json')).status, 1);
  assert.ok(!existsSync(join(dir, 'x.json')));
});

test('le JSON versionné est publiable ; le contrôle du build refuse une leçon privée', () => {
  const releve = JSON.parse(readFileSync(chemin('../src/data/lecons.json'), 'utf8'));
  assert.deepEqual(problemesReleve(releve), []);
  assert.match(problemesReleve({ releve: JOUR, lecons: [JSON.parse(avec({ chiffre: 'vu dans /home/x/y' }))] })[0], /leçon 1 : champ « chiffre » : chemin privé/);
});

test('affichage : guillemets et nombres liés au mot voisin (« seul en fin de ligne, vu à 390 px)', () => {
  assert.equal(lier(REELLES[3].quand), REELLES[3].quand.replace('« Degraded »', '«\u00a0Degraded\u00a0»'));
  assert.equal(lier(REELLES[1].chiffre), "6\u00a0runs avaient attendu jusqu'à 69\u00a0minutes");
});
