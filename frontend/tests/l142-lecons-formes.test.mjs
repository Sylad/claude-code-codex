// L142 — formes fermées et liste privée de noms : ce qui est refusé à l'ajout d'une leçon, et ce qui ne l'est pas.
// Données : chaque cas est une phrase posée dans une vraie leçon de tests/donnees/lecons-publiques.jsonl (copie de la
// vraie source du lead, 30-12-2026) ; les faux refus et les fuites listés viennent de la revue du lot et de sa relecture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { empreinte, lireNoms, problemesFormes, problemesNoms, produire } from '../src/lib/lecons.mjs';

const SOURCE = readFileSync(new URL('./donnees/lecons-publiques.jsonl', import.meta.url), 'utf8');
const REELLES = SOURCE.trim().split('\n').map((l) => JSON.parse(l));
const JOUR = '2026-12-30';
// Liste d'ESSAI (la vraie liste reste hors du dépôt).
const NOMS = lireNoms('Lemoine\neasyJet\n3M\n@pierre.martin\nDupont\nACME\nÉlodie\nJean Martin\n');
const relue = (l) => ({ ...l, relu: empreinte(l) });
const SOURCE_RELUE = `${REELLES.map((l) => JSON.stringify(relue(l))).join('\n')}\n`;
const avec = (champs) => JSON.stringify(relue({ ...REELLES[0], ...champs }));

test('liste privée : mot entier, sans casse ni accent, formes voisines et code en ligne ; rien d’autre', () => {
  const trouves = [
    'vu avec dupont', 'vu avec DUPONT', "l'équipe d'Élodie attendait", 'avec ELODIE', 'avec Elodie', 'le lot de `Dupont`', 'M.Dupont', 'export dupont_2026.csv',
    'Dupont-Durand a validé', '« Dupont »', 'Du\u00adpont a validé', 'vu avec Jean  Martin', 'vu avec Jean\u00a0Martin', 'lot (ACME)', 'mail de pierre.martin ? non : @pierre.martin',
  ];
  for (const t of trouves) assert.equal(problemesNoms(t, NOMS).length, 1, t);
  for (const t of ['2 Mo en 3 Mois', 'un pont dupontel', 'les 3Mo du fichier', 'Jean a dit à Martin', 'acmeisme', 'pierre martin', ...REELLES.flatMap((l) => [l.regle, l.quand, l.mecanisme, l.chiffre])]) {
    assert.deepEqual(problemesNoms(t, NOMS), [], t);
  }
  assert.deepEqual(lireNoms('\uFEFF# titre\r\n  Dupont  \r\n\r\ndupont\r\nJean   Martin\n'), ['dupont', 'jean martin']);
  assert.deepEqual(lireNoms('# rien\n\n'), []);
  // Formes voisines vues à la relecture : apostrophe typographique, espace pour tiret (et l'inverse), nom composé
  // écrit en deux mots, commentaire en fin de ligne, caractères de largeur nulle.
  const voisins = lireNoms("L'Oréal\nSaint-Gobain\nMartin # client\n");
  assert.equal(voisins.length, 3);
  assert.deepEqual(problemesNoms('L’Oréal a validé, Saint Gobain aussi, et Martin', voisins), ['l\'oreal', 'saint gobain', 'martin'].map((n) => `mot de la liste privée de noms « ${n} »`));
  for (const t of ['avec easy Jet', 'avec easy-jet', 'avec EasyJet', 'avec EASYJET', 'Du\u200bpont', 'Du\u2060pont', 'Du\u200dpont', 'saint‑gobain']) {
    assert.equal(problemesNoms(t, [...NOMS, ...voisins]).length, 1, t);
  }
  assert.equal(problemesNoms('vu avec Jean-Martin', NOMS).length, 1);
  assert.deepEqual(problemesNoms('un saint, puis Gobain ; easy à lire, jet d’eau', [...NOMS, ...voisins]), []);
});

test('refusés à tort par l’ancien filtre : sigles, noms d’outils, fichiers et unités passent', () => {
  const permis = [
    'la QA relit le PDF avant la livraison', 'git reset sur HEAD', 'ssh en BatchMode', 'la variable GITHUB_ACTIONS vaut true', 'lire CLAUDE.md en premier',
    'un fichier de 2 Mo', 'Relire le PDF. QA ensuite', 'un hook PreToolUse de Claude Code', 'lancer /clear, puis lire src/lib/x.mjs', 'lire ../src/lib/x.mjs et/ou ./docs/x.md',
    'voir https://github.com/anthropics/skills.', 'voir https://docs.claude.com/fr/hooks', 'le 30/12/2026, 10 $ / mois, 3 km/h, TCP/IP', 'astro@7.4.12 et eslint@latest', 'le paquet @anthropic-ai/sdk',
    'la version 2.1.63 puis 1.2.3.4.5', 'à 20:42:10, ratio 16:9', 'std::vector et Foo::bar', 'environ ~10 000 lignes', 'la balise </article> et <br/>', 'le motif a|b',
    // faux refus vus à la relecture : adresses du site, prix, balises, commentaires, fractions, motifs, unités systemd
    'sous /en/ le bandeau, /nouveautes/ et /api/users', 'la route /projets/x', '50 €/mois/poste', 'fermer </li></ul>', 'la directive //go:build linux, //TODO',
    'environ ~2/3 des essais', String.raw`le motif \\d+ et /foo/g`, String.raw`les suites \n\t et \d+\.\d`, 'relancer wg-quick@wg0.service', 'appeler db::add ou cafe::babe',
    'la version 1.2.3.4 du paquet', 'passer de http:// à https://', 'voir https://github.com./x', 'voir claude.ai/code et github.com/anthropics/skills',
    'Node.js/npm, Next.js/React et README.md/CLAUDE.md', 'voir lecons.mjs:264 et x.ts:12', 'sur localhost:4321', 'un test -e/ou -f',
    ...REELLES.flatMap((l) => [l.regle, l.quand, l.mecanisme, l.chiffre]),
  ];
  for (const t of permis) {
    assert.deepEqual(problemesFormes(t), [], t);
    assert.deepEqual(problemesNoms(t, NOMS), [], t);
  }
});

test('formes fermées refusées : chemin absolu (Unix, ~, lecteur Windows, partage réseau), courriel, IP, adresse web hors liste', () => {
  const refuses = [
    ['lire /home/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »'], ['lire /srv/dev/projets', 'chemin absolu'], ['lire /srv', 'chemin absolu « /srv »'],
['source:/srv/dev/projets/x', 'chemin absolu « /srv/dev/projets/x »'],
    // redirection collée
    ['relancer avec 2>/home/sylad/journal.log', 'chemin absolu « /home/sylad/journal.log »'], ['lancer cmd >/tmp/sortie', 'chemin absolu'], ['lire </srv/dev/entree', 'chemin absolu'],
    ['avec --sortie=/srv/x/y', 'chemin absolu'], ['dans `/var/log/x`', 'chemin absolu'], ['(/opt/outil/bin)', 'chemin absolu'],
    ['lire ~/notes.md', 'chemin absolu « ~/notes.md »'], ['lire ~sylad/notes', 'chemin absolu'], ['lire ~\\notes', 'chemin absolu'],
    ['lire c:\\projets\\x', 'chemin absolu « c:\\projets\\x »'], ['lire D:/projets/x', 'chemin absolu'], ['dans `C:\\Users\\x`', 'chemin absolu'],
    // partage réseau
    ['copier vers \\\\nas\\partage\\lecons', 'chemin absolu « \\\\nas\\partage\\lecons »'], ['copier vers \\\\nas', 'chemin absolu'], ['dans `\\\\nas\\partage`', 'chemin absolu'], ['copier vers //nas/partage/x', 'chemin absolu'],
    ['écrire à a.b@exemple.fr', 'adresse électronique « a.b@exemple.fr »'], ['écrire à <jean@sous.exemple.com>', 'adresse électronique'], ['cloner git@github.com:x/y.git', 'adresse électronique'],
    ['joindre 192.168.1.20', 'adresse IP « 192.168.1.20 »'], ['joindre 10.0.0.1:8080', 'adresse IP'], ['le réseau 10.0.0.0/8', 'adresse IP'], ['joindre fe80::1', 'adresse IP « fe80::1 »'], ['joindre 2001:db8::8a2e:370:7334.', 'adresse IP'],
    ['voir https://exemple.fr/page', 'adresse web hors de la liste permise « https://exemple.fr/page »'], ['voir http://10.0.0.1/x', 'adresse web hors'], ['voir www.exemple.fr', 'adresse web hors'],
    ['lire file:///srv/dev/projets/x', 'adresse web hors'], ['voir ssh://nas/x', 'adresse web hors'], ['voir https://github.com.exemple.fr/x', 'adresse web hors'],
    // fuites vues à la relecture
    [String.raw`lire \Users\sylad\Documents\client`, String.raw`chemin absolu « \Users\sylad\Documents\client »`], ['gcc -I/home/sylad/inc', 'chemin absolu « /home/sylad/inc »'],
    ['docker run -v/home/sylad/secret:/app', 'chemin absolu'], ['tar -C/srv/dev/projets/x', 'chemin absolu'],
    ['voir https://github.com/x?next=https://intranet.exemple.fr/y', 'adresse web hors'], ['voir https://github.com/login?email=jean.dupond@exemple.fr', 'adresse électronique « jean.dupond@exemple.fr »'],
    ['voir https://github.com/x#/home/sylad/secret/notes.md', 'chemin absolu'], ['voir https://github.com/x?h=192.168.1.20', 'adresse IP'], ['voir https://github.com/x?d=C:%5CUsers%5Cx', 'chemin absolu'],
    ['écrire à _jean.dupond@exemple.fr_', 'adresse électronique « jean.dupond@exemple.fr »'], ['écrire à jean@exemple.fr+', 'adresse électronique « jean@exemple.fr »'],
    ['voir intranet.exemple.fr/wiki', 'adresse web hors de la liste permise « intranet.exemple.fr/wiki »'], ['voir nas.local:8080/partage', 'adresse web hors'], ['voir (nas.local:8080)', 'adresse web hors'],
    ['éhttps://exemple.fr/page', 'adresse web hors'], ['2https://exemple.fr/page', 'adresse web hors'],
    ['voir https://moi:secret@github.com/x', 'adresse web hors'], ['voir ftp://github.com/x', 'adresse web hors'], ['joindre 10.0.0.1 en version 2', 'adresse IP'],
    ['voir https://exemple.fr/github.com', 'adresse web hors'], ['voir https://github.com@exemple.fr/x', 'adresse web hors'], ['voir HTTPS://EXEMPLE.FR', 'adresse web hors'],
  ];
  for (const [mecanisme, attendu] of refuses) {
    assert.ok(problemesFormes(mecanisme).some((p) => p.startsWith(attendu)), `${mecanisme} → ${JSON.stringify(problemesFormes(mecanisme))}`);
    assert.throws(() => produire(`${SOURCE_RELUE}${avec({ mecanisme })}`, JOUR, NOMS), (e) => e.message.startsWith('ligne 5 : champ « mecanisme » : '), mecanisme);
  }
  // Chaque champ publié est contrôlé, pas seulement le mécanisme.
  for (const champ of ['regle', 'quand', 'mecanisme', 'chiffre']) {
    for (const prive of ['/home/x/y', 'C:\\x\\y', '\\\\nas\\x']) {
      assert.throws(() => produire(avec({ [champ]: `vu dans ${prive}` }), JOUR, NOMS), new RegExp(`ligne 1 : champ « ${champ} » : chemin absolu`), `${champ} ${prive}`);
    }
  }
});

