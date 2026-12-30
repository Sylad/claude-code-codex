// L142 — leçons publiques : relecture (champ `relu`, empreinte), formes fermées, liste privée de noms, fenêtre de
// 30 jours, commandes du lundi et de relecture.
// Données : tests/donnees/lecons-publiques.jsonl, copie versionnée de la vraie source du lead (30-12-2026), telle
// qu'elle était : sans `relu`. Chaque cas part d'une de ses lignes ; `relu` est posé par la commande du dépôt.
// La liste de noms est une liste d'ESSAI, écrite hors du dépôt le temps du test (la vraie n'y entre jamais).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, appendFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as lib from '../src/lib/lecons.mjs';
import { RACINE, marquerRelue } from '../scripts/lecons-cli.mjs';

const { empreinte, enAttente, etatRelecture, lier, lireNoms, poserRelu, problemesReleve, produire } = lib;
const chemin = (r) => fileURLToPath(new URL(r, import.meta.url));
const COPIE = chemin('./donnees/lecons-publiques.jsonl');
const SCRIPT = chemin('../scripts/lecons.mjs');
const RELIRE = chemin('../scripts/lecons-relire.mjs');
const SOURCE = readFileSync(COPIE, 'utf8');
const REELLES = SOURCE.trim().split('\n').map((l) => JSON.parse(l));
const JOUR = '2026-12-30';
const LISTE = '# liste d’essai\nLemoine\neasyJet\n3M\n@pierre.martin\nDupont\nACME\nÉlodie\nJean Martin\n';
const NOMS = lireNoms(LISTE);
const relue = (l) => ({ ...l, relu: empreinte(l) });
const RELUES = REELLES.map(relue);
const SOURCE_RELUE = `${RELUES.map((l) => JSON.stringify(l)).join('\n')}\n`;
const avec = (champs) => JSON.stringify(relue({ ...REELLES[0], ...champs }));
const passe = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const dossier = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lecons-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

// ── Relecture ───────────────────────────────────────────────────────────────
test('la vraie source, jamais relue : rien n’est publié, les quatre leçons attendent, nommées par leur ligne', () => {
  const { releve, attente } = produire(SOURCE, JOUR, NOMS);
  assert.deepEqual(releve, { releve: JOUR, lecons: [] });
  assert.deepEqual(attente, REELLES.map((l, i) => ({ n: i + 1, etat: 'jamais relue', regle: l.regle })));
});

test('une leçon relue est publiée avec son empreinte ; les autres attendent, la publication continue', () => {
  const source = [JSON.stringify(REELLES[0]), JSON.stringify(RELUES[1]), JSON.stringify(REELLES[2]), JSON.stringify(RELUES[3])].join('\n');
  const { releve, attente } = produire(source, JOUR, NOMS);
  assert.deepEqual(releve.lecons, [RELUES[1], RELUES[3]]);
  assert.deepEqual(attente.map((a) => a.n), [1, 3]);
  assert.deepEqual(produire(SOURCE_RELUE, JOUR, NOMS), { releve: { releve: JOUR, lecons: RELUES }, attente: [] });
});

test('empreinte : SHA-256 des cinq champs publiés ; un champ changé après relecture retire la leçon', () => {
  assert.match(empreinte(REELLES[0]), /^[\da-f]{64}$/);
  assert.equal(new Set(REELLES.map(empreinte)).size, 4);
  for (const champ of ['regle', 'quand', 'mecanisme', 'chiffre', 'date']) {
    const modifiee = { ...RELUES[0], [champ]: champ === 'date' ? '2026-12-29' : `${REELLES[0][champ]}.` };
    assert.notEqual(empreinte(modifiee), RELUES[0].relu, champ);
    const { releve, attente } = produire(`${JSON.stringify(modifiee)}\n${JSON.stringify(RELUES[1])}`, JOUR, NOMS);
    assert.deepEqual(releve.lecons, [RELUES[1]], champ);
    assert.deepEqual(attente, [{ n: 1, etat: 'modifiée depuis sa relecture', regle: modifiee.regle }], champ);
  }
  // Les champs ne se confondent pas : le même texte réparti autrement est une autre leçon.
  assert.notEqual(empreinte({ ...REELLES[0], regle: 'a', quand: 'b c' }), empreinte({ ...REELLES[0], regle: 'a b', quand: 'c' }));
  // Un `relu` qui n'est pas l'empreinte (vrai, texte libre, empreinte d'une autre) ne publie rien.
  for (const relu of [true, 'oui', 'relu le 30-12', RELUES[1].relu, RELUES[0].relu.toUpperCase(), null]) {
    assert.deepEqual(produire(JSON.stringify({ ...REELLES[0], relu }), JOUR, NOMS).releve.lecons, [], String(relu));
  }
});

test('état de relecture : lu dans le seul champ relu ; une valeur qui n’est pas une empreinte donne un état inconnu, pas « modifiée »', () => {
  assert.equal(etatRelecture(REELLES[0]), 'jamais relue');
  assert.equal(etatRelecture(RELUES[0]), 'relue');
  assert.equal(etatRelecture({ ...REELLES[0], relu: RELUES[1].relu }), 'modifiée depuis sa relecture');
  for (const relu of [123, { a: 1 }, 'OUI', null, '', true, ` ${RELUES[0].relu}`, RELUES[0].relu.toUpperCase()]) {
    assert.equal(etatRelecture({ ...REELLES[0], relu }), 'relecture inconnue (champ « relu » qui n’est pas une empreinte)', JSON.stringify(relu));
  }
  const { releve, attente } = produire(JSON.stringify({ ...REELLES[0], relu: 'OUI' }), JOUR, NOMS);
  assert.deepEqual([releve.lecons, attente.map((a) => a.etat)], [[], ['relecture inconnue (champ « relu » qui n’est pas une empreinte)']]);
});

test('la même leçon écrite deux fois : refus à la production, relue ou non — jamais deux cartes', () => {
  for (const l of [RELUES[0], REELLES[0]]) {
    assert.throws(() => produire(`${SOURCE_RELUE}${JSON.stringify(l)}\n`, JOUR, NOMS), { message: 'lignes 1 et 5 : la même leçon est écrite plusieurs fois, en retirer une' });
  }
});

test('noms laissés passer par l’ancien filtre : non publiés sans relu ; refusés à l’ajout quand la liste d’essai les porte', () => {
  const cas = [
    ['1. Lemoine a validé la livraison', 'lemoine'], ['la panne venait d’easyJet', 'easyjet'], ['un lot pour 3M', '3m'],
    ['demander à @pierre.martin', '@pierre.martin'], ['Dupont a bloqué la livraison', 'dupont'], ['un lot pour ACME', 'acme'],
  ];
  for (const [mecanisme, nom] of cas) {
    // 1. Sans relecture (le texte a changé depuis l'empreinte posée) : jamais publiée, même sans le nom en liste.
    const changee = JSON.stringify({ ...RELUES[0], mecanisme });
    const sansNom = produire(`${SOURCE_RELUE}${changee}`, JOUR, lireNoms('Personne'));
    assert.deepEqual(sansNom.releve.lecons, RELUES, mecanisme);
    assert.deepEqual(sansNom.attente.map((a) => [a.n, a.etat]), [[5, 'modifiée depuis sa relecture']], mecanisme);
    // 2. À l'ajout, même relue : refusée par la liste d'essai, le mot trouvé est nommé.
    assert.throws(() => produire(`${SOURCE_RELUE}${avec({ mecanisme })}`, JOUR, NOMS), { message: `ligne 5 : champ « mecanisme » : mot de la liste privée de noms « ${nom} »` }, mecanisme);
  }
});

test('sans liste privée (absente ou vide), rien n’est ajouté', () => {
  for (const noms of [undefined, [], lireNoms('# vide\n')]) assert.throws(() => produire(SOURCE_RELUE, JOUR, noms), /liste privée de noms absente ou vide/);
});

// ── Structure et fenêtre ────────────────────────────────────────────────────
test('tri par date décroissante ; fenêtre de 30 jours, jour du relevé compris', () => {
  const source = ['2026-11-30', '2026-12-01', '2026-12-29', '2026-12-30'].map((date) => avec({ date })).join('\n');
  assert.deepEqual(produire(source, JOUR, NOMS).releve.lecons.map((l) => l.date), ['2026-12-30', '2026-12-29', '2026-12-01']);
});

test('ligne incomplète, champ inconnu, date fausse ou future, JSON illisible : refus avec le numéro de ligne', () => {
  for (const champ of Object.keys(REELLES[0])) {
    assert.throws(() => produire(`${SOURCE}${JSON.stringify({ ...REELLES[0], [champ]: undefined })}`, JOUR, NOMS), new RegExp(`ligne 5 : champ « ${champ} » manquant`));
  }
  const brut = (champs) => JSON.stringify({ ...REELLES[0], ...champs });
  const cas = [
    [brut({ chiffre: '  ' }), /ligne 5 : champ « chiffre » vide/],
    [brut({ chiffre: 6 }), /ligne 5 : champ « chiffre » vide ou qui n'est pas un texte/],
    [brut({ client: 'x' }), /ligne 5 : champ inconnu « client » \(permis : date, regle, quand, mecanisme, chiffre, relu\)/],
    [brut({ date: '2026-02-30' }), /ligne 5 : date « 2026-02-30 » invalide/],
    [brut({ date: '30/12/2026' }), /ligne 5 : date « 30\/12\/2026 » invalide/],
    [brut({ date: '2026-12-31' }), /ligne 5 : date « 2026-12-31 » après le jour du relevé/],
    ['{"date":', /ligne 5 : JSON illisible/],
    ['[]', /ligne 5 : pas un objet JSON/],
  ];
  for (const [ligne, attendu] of cas) assert.throws(() => produire(`${SOURCE}${ligne}`, JOUR, NOMS), attendu);
  assert.throws(() => produire('\n', JOUR, NOMS), /aucune leçon/);
});

// ── Poser `relu` ────────────────────────────────────────────────────────────
test('poserRelu : une seule leçon, désignée par l’empreinte lue ; les autres lignes intactes à l’octet près', () => {
  const { texte, n } = poserRelu(SOURCE, empreinte(REELLES[2]), JOUR);
  assert.equal(n, 3);
  const [avant, apres] = [SOURCE.split('\n'), texte.split('\n')];
  assert.deepEqual(apres.map((l, i) => l === avant[i]), [true, true, false, true, true]);
  assert.deepEqual(JSON.parse(apres[2]), RELUES[2]);
  assert.deepEqual(enAttente(texte, JOUR).map((a) => a.n), [1, 2, 4]);
  // Fins de ligne Windows et marque d'ordre gardées.
  const crlf = `\uFEFF${SOURCE.replaceAll('\n', '\r\n')}`;
  const r = poserRelu(crlf, empreinte(REELLES[0]), JOUR).texte;
  assert.ok(r.startsWith('\uFEFF{') && r.split('\n').slice(0, 4).every((l) => l.endsWith('\r')));
  assert.deepEqual(produire(r, JOUR, NOMS).releve.lecons, [RELUES[0]]);
});

test('poserRelu refuse : empreinte d’un texte changé, forme fausse, leçon déjà relue, écrite deux fois, ou refusée', () => {
  const e = empreinte(REELLES[0]);
  const changee = SOURCE.replace('Une garde qui plante', 'Une garde qui casse');
  assert.throws(() => poserRelu(changee, e, JOUR), /aucune leçon publiable ne porte cette empreinte/);
  for (const faux of ['', 'toutes', '*', e.slice(0, 12), e.toUpperCase(), `${e}0`]) assert.throws(() => poserRelu(SOURCE, faux, JOUR), /n'est pas une empreinte/, faux);
  assert.throws(() => poserRelu(SOURCE_RELUE, e, JOUR), /ligne 1 : leçon déjà relue/);
  assert.throws(() => poserRelu(`${SOURCE}${JSON.stringify(REELLES[0])}\n`, e, JOUR), /lignes 1 et 5 : la même leçon est écrite plusieurs fois/);
  const privee = { ...REELLES[0], quand: 'lire /home/x/y' };
  assert.throws(() => poserRelu(JSON.stringify(privee), empreinte(privee), JOUR), /aucune leçon publiable/);
  // Une leçon modifiée depuis sa relecture se relit : l'empreinte du nouveau texte la désigne.
  const modifiee = { ...RELUES[0], chiffre: '7 gardes fermées' };
  assert.deepEqual(JSON.parse(poserRelu(JSON.stringify(modifiee), empreinte(modifiee), JOUR).texte), relue(modifiee));
});

// ── Commandes ───────────────────────────────────────────────────────────────
test('commande de relecture : affiche chaque leçon non relue en entier ; la commande conseillée, rejouée, en marque une seule', (t) => {
  const dir = dossier(t);
  const [source, liste, sortie] = [join(dir, 'leçons du lead.jsonl'), join(dir, 'noms.txt'), join(dir, 'lecons.json')];
  writeFileSync(source, SOURCE, { mode: 0o600 });
  writeFileSync(liste, LISTE);

  const affiche = passe(RELIRE, source);
  assert.equal(affiche.status, 0, affiche.stderr);
  for (const l of REELLES) for (const c of ['date', 'regle', 'quand', 'mecanisme', 'chiffre']) assert.ok(affiche.stdout.includes(`  ${c} : ${JSON.stringify(l[c])}`), `${c} de « ${l.regle} »`);
  assert.equal(affiche.stdout.match(/ — jamais relue/g).length, 4);
  assert.match(affiche.stdout, /4 leçon\(s\) non publiée\(s\)/);
  assert.equal(readFileSync(source, 'utf8'), SOURCE, 'afficher n’écrit rien');

  // La commande conseillée pour la troisième leçon, jouée telle quelle par un shell, depuis un autre dossier.
  const conseils = [...affiche.stdout.matchAll(/la marquer relue : (.+)/g)].map((m) => m[1]);
  assert.equal(conseils.length, 4);
  const joue = spawnSync('/bin/bash', ['-c', conseils[2]], { encoding: 'utf8', cwd: tmpdir() });
  assert.equal(joue.status, 0, joue.stderr);
  assert.match(joue.stdout, /Leçon de la ligne 3 marquée relue/);
  const apres = readFileSync(source, 'utf8');
  assert.deepEqual(apres.split('\n').map((l, i) => l === SOURCE.split('\n')[i]), [true, true, false, true, true]);
  assert.equal(statSync(source).mode & 0o777, 0o600, 'droits de la source gardés');
  assert.deepEqual(readdirSync(dir).sort(), ['leçons du lead.jsonl', 'noms.txt']);

  // Le passage suivant publie celle-là seule et nomme les trois autres, avec la commande pour les lire.
  const lundi = passe(SCRIPT, source, '--noms', liste, '--jour', JOUR, '--sortie', sortie);
  assert.equal(lundi.status, 0, lundi.stderr);
  assert.deepEqual(JSON.parse(readFileSync(sortie, 'utf8')), { releve: JOUR, lecons: [RELUES[2]] });
  assert.match(lundi.stdout, /1 leçon\(s\) relue\(s\)[\s\S]*3 leçon\(s\) non publiée\(s\), en attente de relecture :\n {2}ligne 1 \(jamais relue\) : "Une garde qui plante/);
  assert.ok(!lundi.stdout.includes('ligne 3 ('));
  const relire = spawnSync('/bin/bash', ['-c', /Les lire en entier : (.+)/.exec(lundi.stdout)[1]], { encoding: 'utf8', cwd: tmpdir() });
  assert.equal(relire.status, 0, relire.stderr);
  assert.equal(relire.stdout.match(/la marquer relue : /g).length, 3);

  // Jamais toutes à la fois ; une empreinte périmée ou déjà posée n'écrit rien.
  const refus = [
    [[source, '--poser', conseils[0].split(' ').at(-1), '--poser', conseils[1].split(' ').at(-1)], /une seule leçon par appel/],
    [[source, '--poser', 'toutes'], /n'est pas une empreinte/],
    [[source, '--poser', empreinte(REELLES[2])], /ligne 3 : leçon déjà relue/],
    [[source, '--poser', empreinte({ ...REELLES[0], regle: 'autre' })], /aucune leçon publiable ne porte cette empreinte/],
    [[], /Usage : /], [[join(dir, 'absent.jsonl')], /Relecture refusée/],
  ];
  for (const [args, attendu] of refus) {
    const r = passe(RELIRE, ...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, attendu);
  }
  assert.equal(readFileSync(source, 'utf8'), apres);

  // Une ligne refusée est montrée avec sa raison, sans commande pour la marquer ; un lien vers la source est suivi.
  writeFileSync(source, `${apres}${JSON.stringify({ ...REELLES[0], quand: 'copier vers \\\\nas\\partage' })}\n`);
  const lien = join(dir, 'lien.jsonl');
  symlinkSync(source, lien);
  const avecRefus = passe(RELIRE, lien);
  assert.match(avecRefus.stdout, /ligne 5 — refusée, à corriger dans la source\n[\s\S]*✗ champ « quand » : chemin absolu/);
  assert.equal(avecRefus.stdout.match(/la marquer relue : /g).length, 3);
  assert.equal(passe(RELIRE, lien, '--poser', empreinte(REELLES[0])).status, 0);
  assert.deepEqual(JSON.parse(readFileSync(source, 'utf8').split('\n')[0]), RELUES[0]);
  assert.ok(statSync(lien, { throwIfNoEntry: false }) && readFileSync(lien, 'utf8') === readFileSync(source, 'utf8'));

  writeFileSync(source, SOURCE_RELUE);
  assert.match(passe(RELIRE, source).stdout, /^Aucune leçon en attente de relecture\.\n$/);

  // Une leçon écrite deux fois : l'affichage le dit et ne conseille pas une commande qui échouerait.
  writeFileSync(source, `${SOURCE}${JSON.stringify(REELLES[0])}\n`);
  const doublon = passe(RELIRE, source).stdout;
  assert.match(doublon, /ligne 1 — écrite plusieurs fois, en retirer une\n[\s\S]*✗ même leçon que la ligne 5\n\nligne 2 — jamais relue/);
  assert.match(doublon, /ligne 5 — écrite plusieurs fois, en retirer une\n[\s\S]*✗ même leçon que la ligne 1\n/);
  assert.equal(doublon.match(/la marquer relue : /g).length, 3);
  assert.ok(!doublon.includes(empreinte(REELLES[0])));

  // Le rappel d'usage se rejoue depuis n'importe quel dossier : chemins absolus, comme les commandes conseillées.
  for (const [script, nom] of [[RELIRE, 'lecons-relire.mjs'], [SCRIPT, 'lecons.mjs']]) {
    assert.ok(passe(script).stderr.includes(`Usage : ${RACINE}/scripts/avec-node.sh node ${RACINE}/frontend/scripts/${nom} <`), nom);
  }
});

test('commande du lundi : une leçon ajoutée puis relue apparaît au passage suivant ; ligne privée ou liste absente, sortie intacte', (t) => {
  const dir = dossier(t);
  const [source, liste, sortie] = [join(dir, 'lecons-publiques.jsonl'), join(dir, 'noms.txt'), join(dir, 'lecons.json')];
  writeFileSync(liste, LISTE);
  const lundi = (...plus) => passe(SCRIPT, source, '--jour', '2027-01-04', '--sortie', sortie, ...plus);

  writeFileSync(source, SOURCE_RELUE);
  assert.equal(lundi('--noms', liste).status, 0);
  assert.equal(JSON.parse(readFileSync(sortie, 'utf8')).lecons.length, 4);

  // Ajoutée, pas encore relue : elle attend ; relue par la commande : en tête au passage suivant.
  const ajoutee = { ...REELLES[0], date: '2027-01-02', regle: 'Une règle ajoutée' };
  writeFileSync(source, `${SOURCE_RELUE}${JSON.stringify(ajoutee)}\n`);
  const attend = lundi('--noms', liste);
  assert.equal(attend.status, 0);
  assert.match(attend.stdout, /ligne 5 \(jamais relue\) : "Une règle ajoutée"/);
  assert.equal(JSON.parse(readFileSync(sortie, 'utf8')).lecons.length, 4);
  // La commande conseillée garde le jour du relevé donné (--jour) : rejouée telle quelle, elle montre la leçon ajoutée.
  const relire = spawnSync('/bin/bash', ['-c', /Les lire en entier : (.+)/.exec(attend.stdout)[1]], { encoding: 'utf8', cwd: tmpdir() });
  assert.equal(relire.status, 0, relire.stderr);
  assert.match(relire.stdout, /ligne 5 — jamais relue/);
  const marquer = /la marquer relue : (.+)/.exec(relire.stdout)[1];
  assert.ok(marquer.endsWith(` --jour 2027-01-04 --poser ${empreinte(ajoutee)}`), marquer);
  // Sans --jour, le jour du relevé est aujourd'hui : une leçon datée après est refusée, rien n'est écrit.
  const tropTot = passe(RELIRE, source, '--jour', JOUR, '--poser', empreinte(ajoutee));
  assert.equal(tropTot.status, 1);
  assert.match(tropTot.stderr, /aucune leçon publiable ne porte cette empreinte/);
  assert.match(passe(RELIRE, source, '--jour', 'lundi').stderr, /--jour « lundi » invalide/);
  assert.equal(spawnSync('/bin/bash', ['-c', marquer], { encoding: 'utf8', cwd: tmpdir() }).status, 0);
  assert.equal(lundi('--noms', liste).status, 0);
  const apres = readFileSync(sortie, 'utf8');
  assert.deepEqual(JSON.parse(apres).lecons[0], relue(ajoutee));
  assert.equal(JSON.parse(apres).lecons.length, 5);

  // Refus : rien n'est écrit, aucun fichier provisoire.
  const privee = (champs) => writeFileSync(source, `${SOURCE_RELUE}${avec(champs)}\n`);
  const refus = [
    [() => privee({ quand: 'lire /home/sylad/x' }), ['--noms', liste], /rien n'est écrit[\s\S]*ligne 5 : champ « quand » : chemin absolu « \/home\/sylad\/x »/],
    [() => privee({ quand: 'lire C:\\Users\\x' }), ['--noms', liste], /ligne 5 : champ « quand » : chemin absolu/],
    [() => privee({ quand: 'copier vers \\\\nas\\partage' }), ['--noms', liste], /ligne 5 : champ « quand » : chemin absolu/],
    [() => privee({ chiffre: '2 lots pour easyJet' }), ['--noms', liste], /ligne 5 : champ « chiffre » : mot de la liste privée de noms « easyjet »/],
    [() => writeFileSync(source, SOURCE_RELUE), [], /liste privée de noms absente : donner son chemin par --noms/],
    [() => {}, ['--noms', join(dir, 'absente.txt')], /liste privée de noms absente \(« .*absente\.txt » n'existe pas\)/],
    [() => writeFileSync(join(dir, 'vide.txt'), '# rien\n'), ['--noms', join(dir, 'vide.txt')], /liste privée de noms vide/],
    [() => {}, ['--noms', COPIE], /est dans le dépôt : elle se garde hors du dépôt/],
    [() => writeFileSync(join(dir, 'vide.txt'), Buffer.from('\xc9lodie\nDupont\n', 'latin1')), ['--noms', join(dir, 'vide.txt')], /n'est pas en UTF-8/],
  ];
  for (const [preparer, args, attendu] of refus) {
    preparer();
    const r = lundi(...args);
    assert.equal(r.status, 1, String(attendu));
    assert.match(r.stderr, attendu);
    assert.equal(readFileSync(sortie, 'utf8'), apres, String(attendu));
  }
  // Un message de refus ne cite pas la liste : seul le mot trouvé dans la leçon est nommé.
  privee({ chiffre: '2 lots pour easyJet' });
  const cite = lundi('--noms', liste).stderr.toLowerCase();
  for (const autre of ['lemoine', 'dupont', 'acme', 'pierre.martin']) assert.ok(!cite.includes(autre), autre);
  assert.deepEqual(readdirSync(dir).sort(), ['lecons-publiques.jsonl', 'lecons.json', 'noms.txt', 'vide.txt']);

  assert.match(passe(SCRIPT).stderr, /Usage : /);
  assert.match(passe(SCRIPT, source, '--jour', 'lundi').stderr, /--jour « lundi » invalide/);
  assert.equal(passe(SCRIPT, join(dir, 'absent.jsonl'), '--noms', liste, '--sortie', join(dir, 'x.json')).status, 1);
  assert.ok(!existsSync(join(dir, 'x.json')));
});

test('source qu’on ne peut pas écrire : la commande dit son refus, la source reste intacte', (t) => {
  const dir = dossier(t);
  const source = join(dir, 'lecons-publiques.jsonl');
  writeFileSync(source, SOURCE);
  chmodSync(dir, 0o500);
  const r = passe(RELIRE, source, '--poser', empreinte(REELLES[0]));
  chmodSync(dir, 0o700);
  if (process.getuid?.() === 0) return t.skip('root écrit partout');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Relecture refusée, rien n'est écrit/);
  assert.equal(readFileSync(source, 'utf8'), SOURCE);
  assert.deepEqual(readdirSync(dir), ['lecons-publiques.jsonl']);
});

test('l’état est relu juste avant d’écrire : une source changée pendant l’appel n’est pas écrasée', (t) => {
  const dir = dossier(t);
  const source = join(dir, 'lecons-publiques.jsonl');
  writeFileSync(source, SOURCE);
  const ajout = `${JSON.stringify({ ...REELLES[1], regle: 'Ajoutée pendant l’appel' })}\n`;
  assert.throws(() => marquerRelue(source, empreinte(REELLES[0]), JOUR, () => appendFileSync(source, ajout)), /la source a changé pendant l’appel : rien n’est écrit/);
  assert.equal(readFileSync(source, 'utf8'), SOURCE + ajout);
  assert.deepEqual(readdirSync(dir), ['lecons-publiques.jsonl']);
  assert.equal(marquerRelue(source, empreinte(REELLES[0]), JOUR), 1);
  assert.deepEqual(JSON.parse(readFileSync(source, 'utf8').split('\n')[0]), RELUES[0]);
});

test('une seule relecture écrit à la fois : verrou refusé s’il est pris ; deux appels simultanés n’annoncent jamais un relu perdu', async (t) => {
  const dir = dossier(t);
  const source = join(dir, 'lecons-publiques.jsonl');
  writeFileSync(source, SOURCE);
  writeFileSync(`${source}.verrou`, '');
  const pris = passe(RELIRE, source, '--poser', empreinte(REELLES[0]));
  assert.equal(pris.status, 1);
  assert.match(pris.stderr, /une autre relecture écrit cette source \(verrou « .*\.verrou »\)/);
  assert.equal(readFileSync(source, 'utf8'), SOURCE);
  assert.ok(existsSync(`${source}.verrou`), 'le verrou d’un autre n’est pas retiré');
  rmSync(`${source}.verrou`);

  const lance = (e) => new Promise((fini) => {
    const p = spawn(process.execPath, [RELIRE, source, '--poser', e]);
    let sortie = '';
    p.stdout.on('data', (d) => { sortie += d; });
    p.on('close', () => fini(sortie));
  });
  for (let tour = 0; tour < 12; tour += 1) {
    writeFileSync(source, SOURCE);
    const sorties = await Promise.all([lance(empreinte(REELLES[0])), lance(empreinte(REELLES[1]))]);
    const annonces = sorties.filter((x) => x.includes('marquée relue')).length;
    assert.equal(readFileSync(source, 'utf8').match(/"relu"/g)?.length ?? 0, annonces, `tour ${tour}`);
    assert.ok(annonces >= 1);
    assert.deepEqual(readdirSync(dir), ['lecons-publiques.jsonl']);
  }
});

// ── Build ───────────────────────────────────────────────────────────────────
test('le JSON versionné : aucun relu qui ne soit dans la source — la copie de la vraie source n’en porte pas, la page attend', () => {
  const releve = JSON.parse(readFileSync(chemin('../src/data/lecons.json'), 'utf8'));
  assert.deepEqual(problemesReleve(releve), []);
  // Une leçon publiée qui est une ligne de la copie doit y être relue, par la commande, avec la même empreinte :
  // un `relu` ne se fabrique ni dans le JSON ni dans un test.
  for (const l of releve.lecons) {
    const ligne = REELLES.find((r) => empreinte(r) === empreinte(l));
    if (ligne) assert.equal(ligne.relu, l.relu, l.regle);
  }
  assert.deepEqual(releve, { releve: JOUR, lecons: produire(SOURCE, JOUR, NOMS).releve.lecons });
});

test('contrôle du build : relu absent ou différent, forme fermée, sans la liste privée', () => {
  const de = (l) => problemesReleve({ releve: JOUR, lecons: [RELUES[1], l] });
  assert.deepEqual(de(RELUES[0]), []);
  assert.deepEqual(de(REELLES[0]), ["leçon 2 : jamais relue (champ « relu » absent ou différent de l'empreinte)"]);
  assert.deepEqual(de({ ...RELUES[0], chiffre: '7 gardes fermées' }), ["leçon 2 : modifiée depuis sa relecture (champ « relu » absent ou différent de l'empreinte)"]);
  assert.deepEqual(de({ ...RELUES[0], relu: RELUES[1].relu }), ["leçon 2 : modifiée depuis sa relecture (champ « relu » absent ou différent de l'empreinte)"]);
  for (const prive of ['vu dans /home/x/y', 'vu dans C:\\x\\y', 'vu dans \\\\nas\\x']) {
    assert.match(de(relue({ ...REELLES[0], chiffre: prive }))[0], /leçon 2 : champ « chiffre » : chemin absolu/, prive);
  }
  // Pas de liste privée au build (la CI ne l'a pas) : un nom relu par le lead n'y est pas rejugé.
  assert.deepEqual(de(relue({ ...REELLES[0], chiffre: '2 lots pour ACME' })), []);
  assert.deepEqual(problemesReleve({ releve: 'hier', lecons: [] }), ['relevé illisible']);
  assert.deepEqual(problemesReleve({ releve: JOUR, lecons: 'aucune' }), ['relevé illisible']);
  // Ni deux cartes pour une leçon, ni une leçon hors de la fenêtre des 30 jours.
  assert.deepEqual(problemesReleve({ releve: JOUR, lecons: [RELUES[0], RELUES[1], RELUES[0]] }), ['leçon 3 : même leçon que la leçon 1']);
  assert.deepEqual(de(relue({ ...REELLES[0], date: '2026-11-30' })), ['leçon 2 : date « 2026-11-30 » hors des 30 derniers jours au 2026-12-30']);
  assert.deepEqual(de(relue({ ...REELLES[0], date: '2026-12-01' })), []);
});

test('l’ancien moyen est retiré : ni NOMS_PERMIS, ni DEBUT_DE_PHRASE, ni détection de noms propres', () => {
  for (const nom of ['NOMS_PERMIS', 'DEBUT_DE_PHRASE', 'problemesPrives']) assert.ok(!(nom in lib), nom);
  const racine = chemin('../..');
  const fichiers = [
    'README.md', 'CLAUDE.md',
    ...['frontend/src', 'frontend/scripts', 'docs'].flatMap((d) => readdirSync(join(racine, d), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.(mjs|ts|astro|vue|md|json)$/.test(f.name)).map((f) => join(f.parentPath, f.name))),
  ];
  assert.ok(fichiers.length > 50);
  for (const f of fichiers) {
    assert.doesNotMatch(readFileSync(f.startsWith('/') ? f : join(racine, f), 'utf8'), /NOMS_PERMIS|DEBUT_DE_PHRASE|MOT_A_MAJUSCULE|problemesPrives/, f);
  }
});

test('affichage : guillemets et nombres liés au mot voisin (« seul en fin de ligne, vu à 390 px)', () => {
  assert.equal(lier(REELLES[3].quand), REELLES[3].quand.replace('« Degraded »', '«\u00a0Degraded\u00a0»'));
  assert.equal(lier(REELLES[1].chiffre), "6\u00a0runs avaient attendu jusqu'à 69\u00a0minutes");
});
