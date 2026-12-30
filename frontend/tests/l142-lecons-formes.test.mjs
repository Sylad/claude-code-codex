// L142 — formes fermées et liste privée de noms : ce qui est refusé à l'ajout d'une leçon, et ce qui ne l'est pas.
// Données : chaque cas est une phrase posée dans une vraie leçon de tests/donnees/lecons-publiques.jsonl (copie de la
// vraie source du lead, 30-12-2026) ; les faux refus et les fuites listés viennent de la revue du lot et de sa relecture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { empreinte, lireNoms, problemesFormes, problemesNoms, produire } from '../src/lib/lecons.mjs';
import * as formes from '../src/lib/lecons-formes.mjs';

const { CHEMINS_PERMIS } = formes;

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
    'la version 2.1.63 puis 1.2.3.4.5', 'à 20:42:10, ratio 16:9', 'std::vector et Foo::bar', 'environ ~10 000 lignes', 'la balise <br/>', 'le motif a|b',
    // faux refus vus à la relecture : adresses du site, prix, balises, commentaires, fractions, motifs, unités systemd
    'sous /en/ le bandeau, /nouveautes/ et /api/users', 'la directive //go:build linux, //TODO',
    'environ ~2/3 des essais', String.raw`le motif \\d+ et s/foo/x/g`, String.raw`les suites \n\t et \d+\.\d`, 'relancer wg-quick@wg0.service', 'appeler db::add ou cafe::babe',
    'la version 1.2.3.4 du paquet', 'passer de http:// à https://', 'voir https://github.com./x', 'voir claude.ai/code et github.com/anthropics/skills',
    'Node.js/npm, Next.js/React et README.md/CLAUDE.md', 'voir lecons.mjs:264 et x.ts:12', 'sur localhost:4321',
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

// ── Cas voisins (passe du 30-12, 3e) ─────────────────────────────────────────
// Le fichier de revue qui les liste n'était pas lisible depuis la machine du run : ces cas viennent d'une sonde du
// filtre sur les formes voisines de celles déjà refusées, chacun posé dans la vraie leçon 1 de la copie de la source
// (`refuse`, `refuseNom` : par la production entière) ; les cas « relecture A… » viennent de la relecture de cette passe.
// Chaque garde note son écart ; le test les affirme tous d'un coup, en fin de test : `assert.deepEqual(ecarts.splice(0), [])`.
const ecarts = [];
const refusDe = (mecanisme) => {
  try {
    produire(`${SOURCE_RELUE}${avec({ mecanisme })}`, JOUR, NOMS);
    return 'aucun refus';
  } catch (e) {
    return e.message;
  }
};
const refuse = (mecanisme, attendu) => {
  const formes = problemesFormes(mecanisme);
  if (!formes.some((p) => p.startsWith(attendu))) ecarts.push(`${JSON.stringify(mecanisme)} : attendu « ${attendu} », obtenu ${JSON.stringify(formes)}`);
  if (!refusDe(mecanisme).startsWith(`ligne 5 : champ « mecanisme » : ${attendu}`)) ecarts.push(`${JSON.stringify(mecanisme)} à la production : ${refusDe(mecanisme)}`);
};
const refuseNom = (mecanisme, nom) => {
  const attendu = `mot de la liste privée de noms « ${nom} »`;
  const noms = problemesNoms(mecanisme, NOMS);
  if (noms.length !== 1 || noms[0] !== attendu) ecarts.push(`${JSON.stringify(mecanisme)} : attendu ${attendu}, obtenu ${JSON.stringify(noms)}`);
  if (refusDe(mecanisme) !== `ligne 5 : champ « mecanisme » : ${attendu}`) ecarts.push(`${JSON.stringify(mecanisme)} à la production : ${refusDe(mecanisme)}`);
};
const permis = (t) => {
  const refus = [...problemesFormes(t), ...problemesNoms(t, NOMS)];
  if (refus.length > 0) ecarts.push(`${JSON.stringify(t)} refusé à tort : ${JSON.stringify(refus)}`);
};

test('voisin 1 — nom de la liste coupé par un caractère invisible, quel qu’il soit (séparateur invisible, marque de sens)', () => {
  for (const t of ['Du\u2063pont a validé', 'D\u200eupont a validé', 'Du\u061cpont', 'Du\u180epont', 'Dupont\u202e', 'le lot de `Du\u2063pont`']) refuseNom(t, 'dupont');
  assert.deepEqual(problemesNoms('du\u2063 pont', NOMS), []);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 2 — forme fermée coupée par un caractère invisible : chemin (Unix, lecteur, partage), courriel, IP, adresse web', () => {
  refuse('lire /ho\u200bme/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('lire C\u200b:\\Users\\x', 'chemin absolu');
  refuse('copier vers \\\\n\u2060as\\partage', 'chemin absolu');
  refuse('écrire à jean@exe\u200bmple.fr', 'adresse électronique « jean@exemple.fr »');
  refuse('écrire à jean\u00ad@exemple.fr', 'adresse électronique');
  refuse('joindre 192.168\u200b.1.20', 'adresse IP « 192.168.1.20 »');
  refuse('voir h\u200bttps://exemple.fr/page', 'adresse web hors');
  refuse('dans `/ho\u200bme/sylad`', 'chemin absolu');
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 3 — forme fermée écrite en caractères de compatibilité (pleine largeur)', () => {
  refuse('lire ／home／sylad／notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('lire Ｃ：＼Users＼x', 'chemin absolu');
  refuse('copier vers ＼＼nas＼partage', 'chemin absolu');
  refuse('écrire à jean.dupond＠exemple.fr', 'adresse électronique « jean.dupond@exemple.fr »');
  refuse('joindre １９２.１６８.１.２０', 'adresse IP « 192.168.1.20 »');
  refuse('voir ｈttps：//exemple.fr/page', 'adresse web hors');
  for (const t of ['un écart de 10 % … puis 2 m²', 'le n° 3 ; ½ des essais', 'lire CLAUDE.md']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 4 — nom de plusieurs mots écrit collé, ou joint par « _ » ou « . » (identifiant, nom de fichier)', () => {
  for (const t of ['vu avec Jean_Martin', 'compte jean.martin', 'dossier JeanMartin', 'export jean_martin_2026.csv', 'dans `jean.martin`']) refuseNom(t, 'jean martin');
  for (const t of ['avec easy_jet', 'avec easy.jet']) refuseNom(t, 'easyjet');
  for (const t of ['Jean, Martin', 'Jean a dit à Martin', 'jeanmartinet', 'pierre martin', 'un jet easy']) assert.deepEqual(problemesNoms(t, NOMS), [], t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 5 — chemin sous le dossier personnel écrit par une variable d’environnement (Unix, Windows, PowerShell)', () => {
  refuse('lire $HOME/notes.md', 'chemin absolu « $HOME/notes.md »');
  refuse('lire ${HOME}/projets/x', 'chemin absolu');
  refuse('lire %USERPROFILE%\\Documents\\client', 'chemin absolu « %USERPROFILE%\\Documents\\client »');
  refuse('lire %APPDATA%\\outil', 'chemin absolu');
  refuse('lire $env:USERPROFILE\\Documents', 'chemin absolu');
  refuse('dans `$HOME/.config/x`', 'chemin absolu');
  refuse('avec --sortie=$HOME/x', 'chemin absolu');
  for (const t of ['la variable $HOME vaut le dossier personnel', 'lire %USERPROFILE% puis $PATH', 'le prix : 10 $ par mois', '$HOMEBREW_PREFIX/bin reste relatif à l’outil']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 6 — chemin absolu sous une racine oubliée : /run, lecteur Windows vu de Git Bash ou de Cygwin', () => {
  refuse('lire /run/user/1000/x', 'chemin absolu « /run/user/1000/x »');
  refuse('lire /run/media/sylad/CLE', 'chemin absolu');
  refuse('lire /c/Users/sylad/Documents', 'chemin absolu « /c/Users/sylad/Documents »');
  refuse('lire /cygdrive/c/projets', 'chemin absolu');
  refuse('lancer cmd >/run/user/1000/x.sock', 'chemin absolu');
  for (const t of ['npm run build', 'lancer /clear', 'sous /en/ et /api/users']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 7 — adresse IP écrite avec des zéros de tête', () => {
  refuse('joindre 192.168.001.020', 'adresse IP « 192.168.001.020 »');
  refuse('joindre 010.000.000.001:8080', 'adresse IP');
  for (const t of ['la version 01.02.03 du paquet', 'le 01.02.2026', 'la version 2.1.63 puis 1.2.3.4.5']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 8 — adresse web écrite avec une seule barre, ou sans barre, après http(s):', () => {
  refuse('voir https:/exemple.fr/page', 'adresse web hors');
  refuse('voir https:exemple.fr/page', 'adresse web hors');
  refuse('voir HTTP:/intranet.exemple.fr', 'adresse web hors');
  for (const t of ['passer de http:// à https://', 'en https: toujours', 'voir https:/github.com/anthropics/skills', 'le schéma https:, pas http:']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('voisin 9 — adresse IP d’un réseau privé écrite après « version » : refusée ; un numéro de version à quatre nombres passe', () => {
  for (const t of ['la version 10.0.0.1 du serveur', 'la version 192.168.1.20 du serveur', 'la version 172.16.4.2 du serveur', 'la version 172.31.255.1 du serveur',
    'la version 127.0.0.1 du serveur', 'la version 169.254.1.1 du serveur']) refuse(t, `adresse IP « ${t.split(' ')[2]} »`);
  for (const t of ['la version 1.2.3.4 du paquet', 'la version 172.32.0.1 du paquet', 'la version 11.0.0.1 du paquet', 'Version 7.4.12.1']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

// ── Défauts vus à la relecture de cette passe ───────────────────────────────
test('relecture A1 — caractère invisible hors catégorie Cf (sélecteur de variante, CGJ) : la forme reste refusée', () => {
  refuse('lire /ho\ufe0fme/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('écrire à jean@exe\u034fmple.fr', 'adresse électronique « jean@exemple.fr »');
  refuse('joindre 192.168\ufe0f.1.20', 'adresse IP « 192.168.1.20 »');
  refuse('lire C\u034f:\\Users\\x', 'chemin absolu');
  refuse('copier vers \\\\n\ufe0fas\\partage', 'chemin absolu');
  refuseNom('Du\u034fpont a validé', 'dupont');
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A2 — ce que la lecture « comme un lecteur » ne doit pas laisser passer : chemin après « … », chemin après une espace de largeur nulle', () => {
  refuse('lire …/home/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('lire …／home／sylad／notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('copié dans\u200b/home/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('copié dans\u200bC:\\Users\\x', 'chemin absolu');
  refuse('copié dans\u200b\\\\nas\\partage', 'chemin absolu');
  // chaque lecture a son cas : espace de largeur nulle devant un chemin en pleine largeur ; césure invisible devant un chemin
  refuse('copié dans\u200b／home／sylad／notes.md', 'chemin absolu « /home/sylad/notes.md »');
  refuse('copié dans\u00ad/home/sylad/notes.md', 'chemin absolu « /home/sylad/notes.md »');
  for (const t of ['et ainsi de suite… puis src/lib/x.mjs', 'lire ../x … ou ./y']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A3 — « http: » suivi d’un port ou d’un mot n’est pas une adresse ; suivi d’un hôte à point, si', () => {
  for (const t of ['le port http:80 est fermé', 'servir en https:443', 'proxy http:proxy', 'le schéma (http:ou https:)', 'voir https:github.com/anthropics/skills']) permis(t);
  refuse('voir https:exemple.fr/page', 'adresse web hors de la liste permise « https://exemple.fr/page »');
  refuse('voir http:intranet.exemple.fr', 'adresse web hors');
  refuse('voir xhttps:/exemple.fr/page', 'adresse web hors');
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A4 — dossier personnel par variable : entre guillemets, $env:, ${env:…}, %HOME%, sans tenir compte de la casse', () => {
  for (const t of ['lire "$HOME"/projets/client', "lire '$HOME'/projets", 'lire $env:HOME/projets', 'lire $USERPROFILE/Documents', 'lire %HOME%\\Documents', 'lire ${env:USERPROFILE}\\Documents',
    'lire $home/x', 'lire %userprofile%\\x', 'lire %HOMEPATH%\\x', 'lire %LOCALAPPDATA%\\outil', 'lire $env:LOCALAPPDATA\\outil', 'lire a$HOME/x']) refuse(t, 'chemin absolu');
  for (const t of ['"$HOME" puis /clear', 'la variable ${HOME}, puis %APPDATA%', '$HOMEBREW_PREFIX/bin et $HOMEPAGE/x']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A5 — lecteur Windows vu de Git Bash quel que soit le dossier et la casse ; /run et /cygdrive collés à une option', () => {
  refuse('lire /c/users/sylad/Documents', 'chemin absolu « /c/users/sylad/Documents »');
  refuse('lire /d/projets/client', 'chemin absolu « /d/projets/client »');
  refuse('lire /C/Windows/System32', 'chemin absolu');
  refuse('gcc -I/run/user/1000/inc', 'chemin absolu « /run/user/1000/inc »');
  refuse('gcc -I/d/projets/inc', 'chemin absolu');
  refuse('tar -C/cygdrive/c/projets', 'chemin absolu');
  for (const t of ['lire src/d/projets', 'lire src/run/user/x', 'lire ./cygdrive/c', 'remplacer s/a/b/ partout']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A6 — un nom n’est pas reconnu à travers une fin de phrase : « . » ou « _ » ne joint que deux mots collés', () => {
  for (const t of ['c’est easy. Jet d’eau ensuite', 'validé par Jean. Martin a relu', 'easy ._ jet', 'jean ._martin', 'Jean . Martin']) assert.deepEqual(problemesNoms(t, NOMS), [], t);
  permis('validé par Jean. Martin a relu');
  refuseNom('compte jean.martin.', 'jean martin');
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A7 — /run et /cygdrive n’ont plus de cas particulier (arbitrage de 11 h 45) : refusés comme tout « /mot » hors de CHEMINS_PERMIS', () => {
  for (const t of ['appeler POST /run/123 sur l’API', 'la commande /run/tests du dépôt', 'lancer /run/users', 'voir /cygdrive seul']) refuse(t, `chemin absolu « /${t.split(' /')[1].split(' ')[0]} »`);
  refuse('lire /run/secrets/jeton', 'chemin absolu « /run/secrets/jeton »');
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A8 — un numéro à quatre nombres n’est pas une adresse IP : zéros de tête comptés seulement sur trois chiffres', () => {
  for (const t of ['le chapitre 01.02.03.04', 'à 12.30.00.000', 'la section 1.02.3.04']) permis(t);
  refuse('joindre 192.168.001.020', 'adresse IP « 192.168.001.020 »');
  refuse('joindre 010.000.000.001', 'adresse IP');
  refuse('la version 010.0.0.1 du serveur', 'adresse IP « 010.0.0.1 »');
  refuse('la version 172.020.4.2 du serveur', 'adresse IP');
  for (const t of ['la version 172.20.4.2 du serveur', 'la version 172.29.0.1 du serveur']) refuse(t, `adresse IP « ${t.split(' ')[2]} »`);
  for (const t of ['la version 172.15.0.1 du paquet', 'la version 172.200.0.1 du paquet', 'la version 192.169.0.1 du paquet']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('relecture A9 — zéros de tête dans une adresse IPv4 portée par une adresse IPv6', () => {
  refuse('joindre ::ffff:192.168.001.020', 'adresse IP « ::ffff:192.168.001.020 »');
  refuse('joindre ::ffff:192.168.1.20', 'adresse IP');
  assert.deepEqual(ecarts.splice(0), []);
});

// ── Arbitrage du lead, 30-12, 11 h 45 : la règle des chemins Unix s'inverse (fiche du lot, points A à E) ────────
// Cas : les deux preuves de la revue du lot (.cadence/revues/claude-code-codex-L142.md du dépôt parent, défauts 1 et 2),
// les cas d'acceptation de la fiche, et les cas que les tests ci-dessus attendaient permis et que la règle refuse
// désormais. Chacun est posé dans la vraie leçon 1 de tests/donnees/lecons-publiques.jsonl (`refuse` : production entière).
const AJOUT = (mot) => ` : s'il est public, ajouter « ${mot} » à CHEMINS_PERMIS (frontend/src/lib/lecons-formes.mjs)`;

test('arbitrage A — tout « /mot » hors de CHEMINS_PERMIS est refusé, quel que soit le mot ; les deux preuves de la revue', () => {
  refuse('ouvrir le dossier « /archives clients/paie/decembre »', 'chemin absolu « /archives »');
  refuse('lire /archives/paie.csv', 'chemin absolu « /archives/paie.csv »');
  refuse('lire /data/clients/paie.csv', 'chemin absolu « /data/clients/paie.csv »');
  refuse('avec --dossier=/x', 'chemin absolu « /x »');
  // deux reformulations et des formes voisines, code en ligne compris
  for (const t of ['le dossier `/archives clients/paie`', 'dans "/archives clients"', 'copié sous /données/projet', 'vu dans (/x)', 'lire /.ssh/config', 'lire /2026/paie']) refuse(t, 'chemin absolu « /');
  // attendus permis avant l'arbitrage : ni commande ni route publique du site, donc refusés
  for (const t of ['la route /projets/x', '50 €/mois/poste', 'le prix : 10 $/mois', 'fermer </li></ul>', 'la balise </article>', 'le motif /foo/g', 'le drapeau /g/ du motif',
    'la route /c/ du site', 'lancer /run puis /clear', 'sous /en-cours/x', 'sous /EN/x', 'sous /en/ puis /prive/x']) refuse(t, 'chemin absolu « /');
  assert.deepEqual(ecarts.splice(0), []);
});

test('arbitrage A — CHEMINS_PERMIS : liste courte de commandes et de routes publiques ; une route publique reste acceptée, sous-chemin compris', () => {
  assert.deepEqual(CHEMINS_PERMIS, ['clear', 'compact', 'hud', 'api', 'en', 'app', 'nouveautes']);
  for (const t of ['lancer /clear, /compact puis /hud.', 'sous /en/ le bandeau, /nouveautes/ et /api/users', 'la route /app', 'dans `/api/users`', 'la page (/en/case-studies/cadence/)']) permis(t);
  assert.ok(!('RACINES' in formes));
  assert.doesNotMatch(readFileSync(new URL('../src/lib/lecons-formes.mjs', import.meta.url), 'utf8'), /RACINES|cygdrive|run\\\//);
  assert.deepEqual(ecarts.splice(0), []);
});

test('arbitrage B — un mot qui commence par « - » et porte un « / » après une ou plusieurs lettres est refusé, sans liste', () => {
  refuse('archiver avec tar -czf/srv/paie/decembre.tgz paie', 'chemin absolu « /srv/paie/decembre.tgz »');
  refuse('tar -xzf/home/x', 'chemin absolu « /home/x »');
  refuse('rsync -av/home/x', 'chemin absolu « /home/x »');
  refuse('rsync -av/data/x', 'chemin absolu « /data/x »');
  refuse('option -I/inc/x', 'chemin absolu « /inc/x »');
  refuse('un test -e/ou -f', 'chemin absolu « /ou »');
  refuse('dans `tar -czf/srv/paie/x.tgz`', 'chemin absolu');
  for (const t of ['peut-être/ou pas', 'un test -e ou -f', 'git log -n 3', 'le sous-dossier src/lib']) permis(t);
  assert.deepEqual(ecarts.splice(0), []);
});

test('arbitrage C — le refus nomme le morceau refusé et dit où l’ajouter s’il est public', () => {
  assert.deepEqual(problemesFormes('lire /archives/paie.csv'), [`chemin absolu « /archives/paie.csv »${AJOUT('archives')}`]);
  assert.deepEqual(problemesFormes('ouvrir le dossier « /archives clients/paie/decembre »'), [`chemin absolu « /archives »${AJOUT('archives')}`]);
  // une option collée n'a pas de liste : aucun conseil d'ajout
  assert.deepEqual(problemesFormes('tar -xzf/home/x'), ['chemin absolu « /home/x »']);
  assert.deepEqual(problemesFormes('lire C:\\x\\y'), ['chemin absolu « C:\\x\\y »']);
});

test('arbitrage D et E — restent permis : et/ou, km/h, chemin relatif, fraction ; formes Windows, ~, variable, réseau, IP, adresse web inchangées', () => {
  for (const t of ['et/ou', '3 km/h', 'lire src/lib/x.mjs', 'lire ../x', 'environ 2/3 des essais', 'le 30/12/2026', 'la racine / seule', '10 $ / mois', 'la balise <br />']) permis(t);
  for (const [t, attendu] of [['lire C:\\Users\\x', 'chemin absolu'], ['lire ~/notes.md', 'chemin absolu « ~/notes.md »'], ['lire $HOME/notes.md', 'chemin absolu « $HOME/notes.md »'],
    ['copier vers \\\\nas\\partage', 'chemin absolu'], ['copier vers //nas/partage/x', 'chemin absolu'], ['joindre 192.168.1.20', 'adresse IP'], ['voir https://exemple.fr/page', 'adresse web hors']]) refuse(t, attendu);
  assert.deepEqual(ecarts.splice(0), []);
});

test('arbitrage — chaque champ publié refuse un chemin Unix sous une racine à espace, un lecteur Windows et un partage réseau', () => {
  for (const champ of ['regle', 'quand', 'mecanisme', 'chiffre']) {
    for (const prive of ['« /archives clients/paie/decembre »', 'tar -czf/srv/paie/decembre.tgz', 'D:\\paie\\x', '\\\\nas\\paie']) {
      assert.throws(() => produire(avec({ [champ]: `vu dans ${prive}` }), JOUR, NOMS), new RegExp(`ligne 1 : champ « ${champ} » : chemin absolu`), `${champ} ${prive}`);
    }
    assert.equal(produire(avec({ [champ]: 'vu sous /en/ et /api/users' }), JOUR, NOMS).releve.lecons.length, 1, champ);
  }
});

// Relecture du 30-12 (sous-agent neuf) : défauts montrés sur l'arbitrage, un test par défaut.
const debutRefus = (t) => (problemesFormes(t)[0] ?? '').replace(/ : s'il est public.*/, '');

test('relecture B1 — option collée : option longue, option à chiffre ou « _ », tiret typographique', () => {
  for (const [t, chemin] of [['sauver avec tar --exclude/srv/paie/x', '/srv/paie/x'], ['tar --directory/srv/paie', '/srv/paie'], ['gcc -I2/srv/paie/inc', '/srv/paie/inc'],
    ['tar -C9/srv/paie', '/srv/paie'], ['rsync --dry-run/srv/paie', '/srv/paie'], ['cmd -D_x/srv/paie', '/srv/paie'], ['tar \u2013czf/srv/paie/x.tgz', '/srv/paie/x.tgz'], ['tar \u2014czf/srv/x', '/srv/x'], ['tar \u2212czf/srv/x', '/srv/x']]) {
    assert.deepEqual(problemesFormes(t), [`chemin absolu « ${chemin} »`], t);
  }
  for (const t of ['peut-être/ou pas', 'un sous-dossier/fichier', 'le rapport -5/3', 'la plage 10\u201320/30', 'option --a=b/c']) assert.deepEqual(problemesFormes(t), [], t);
});

test('relecture A10 — « /mot » dont le premier dossier commence par un signe : refusé comme tout chemin absolu', () => {
  for (const [t, chemin] of [['monter /@home/jean/paie/decembre.csv', '/@home/jean/paie/decembre.csv'], ['lire /@clients', '/@clients'], ['lire /-prive', '/-prive'],
    ['lire /+paie/x', '/+paie/x'], ['lire /$USER/paie', '/$USER/paie'], ['lire /%paie', '/%paie'], ['lire /#paie', '/#paie']]) {
    assert.deepEqual(problemesFormes(t), [`chemin absolu « ${chemin} »`], t);
  }
  for (const t of ['la balise <br/>', 'la balise <br />', 'a / b', '// commentaire', '/* note */', 'la racine (/)']) assert.deepEqual(problemesFormes(t), [], t);
});

test('relecture C1 — le conseil nomme un mot simple (lettres, chiffres, « _ », « - »), sans la ponctuation collée ; la liste n’a que de tels mots', () => {
  for (const [t, morceau, mot] of [['lancer /loop.', '/loop.', 'loop'], ['la commande (/deploy)', '/deploy)', 'deploy'], ['la commande `/deploy`', '/deploy`', 'deploy'],
    ['lancer /deploy, puis', '/deploy,', 'deploy'], ['lire /paie.csv', '/paie.csv', 'paie'], ['fermer </li>', '/li>', 'li'], ['lire /mon-dossier/x', '/mon-dossier/x', 'mon-dossier']]) {
    assert.deepEqual(problemesFormes(t), [`chemin absolu « ${morceau} »${AJOUT(mot)}`], t);
  }
  assert.deepEqual(problemesFormes('lire /.ssh/config'), ['chemin absolu « /.ssh/config »']);
  for (const mot of CHEMINS_PERMIS) assert.match(mot, /^[\p{L}\p{N}_][\p{L}\p{N}_-]*$/u, mot);
});

test('relecture D1 — règle A tenue à la lettre : un « /mot » après un signe hors de « _ . ~ - / » est refusé, même dans un texte sans chemin privé', () => {
  // Décision laissée au lead (DÉCISION-LEAD du commit) : ces textes étaient permis avant l'arbitrage.
  for (const [t, chemin] of [['lire tests/**/x.test.mjs', '/x.test.mjs'], ['ignorer **/node_modules', '/node_modules'], ['cron */5 * * * *', '/5'], ['la moyenne (a+b)/2', '/2'],
    ['100 %/an', '/an'], ['lire ${TMPDIR}/x', '/x'], ['lire "$DIR"/x', '/x'], ['lire $(pwd)/x', '/x'], ['lire %TEMP%/x', '/x']]) {
    assert.equal(debutRefus(t), `chemin absolu « ${chemin} »`, t);
  }
  assert.deepEqual(problemesFormes('voir https://github.com/x?next=/accueil'), [`chemin absolu « /accueil »${AJOUT('accueil')}`]);
  assert.deepEqual(problemesFormes('voir https://github.com/x#/route'), [`chemin absolu « /route »${AJOUT('route')}`]);
  for (const t of ['lire $TMPDIR/x', 'lire $PWD/x', 'voir https://github.com/x?next=accueil', 'voir https://github.com/Sylad/cadence']) assert.deepEqual(problemesFormes(t), [], t);
});
