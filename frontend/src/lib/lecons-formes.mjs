/**
 * L142 — ce qui fait refuser une leçon à l'ajout sans juger le sens d'un mot :
 * - des formes fermées (`problemesFormes`) : adresse électronique, adresse IP, chemin absolu (Unix sous une racine
 *   de système, `~`, lecteur Windows, partage réseau), adresse web hors de HOTES_PERMIS ;
 * - les mots d'une liste privée de noms (`problemesNoms`), lue hors du dépôt par le script.
 * Module pur : aucune lecture de fichier.
 */
import { isIP } from 'node:net';

/** Seuls hôtes permis dans une adresse web (et leurs sous-domaines), en http ou https. */
export const HOTES_PERMIS = ['github.com', 'anthropic.com', 'claude.com', 'claude.ai', 'npmjs.com', 'claude-code-codex-25m.pages.dev'];

// ── Formes fermées ──────────────────────────────────────────────────────────
/** Adresse écrite avec son schéma (« https://… », « file://… ») ou en « www. ». Un schéma seul (« http:// ») n'en est pas une. */
const ADRESSE_WEB = /(?:(?<![a-z\d+.-])[a-z\d+.-]*:\/\/(?=[^\s«»"'`<>])|(?<![\p{L}\p{N}])www\.(?=[\p{L}\p{N}]))[^\s«»"'`<>]*/giu;
const CANDIDAT_IP = /(?<![\p{L}\p{N}.:])[\dA-Fa-f:.]*[\dA-Fa-f](?![\p{L}\p{N}])/gu;
/** « Node.js/npm », « lecons.mjs:264 » : un nom de fichier, pas un hôte. */
const EXTENSIONS = new Set(('js mjs cjs ts tsx jsx json jsonl md mdx astro vue html css scss yaml yml toml txt sh py rb rs go java php sql xml'
  + ' svg png jpg log csv ini env cfg conf lock').split(' '));
/** « wg-quick@wg0.service » : une unité systemd, pas une adresse électronique. */
const UNITES = new Set(['service', 'socket', 'timer', 'target', 'mount', 'path', 'slice', 'scope']);
/** Racines de système : seul un chemin qui en part est un chemin absolu Unix ; « /en/ », « /api/users » sont des adresses du site. */
const RACINES = 'home|srv|root|etc|var|opt|mnt|media|tmp|usr|dev|proc|sys|boot|bin|sbin|lib|lib64|snap|nix|private|Users|Volumes|Library|Applications';
/** Ce qui peut précéder un chemin Unix : rien qui en fasse un chemin relatif (« src/home », « ./home », « ~/home »)… */
const AVANT = String.raw`(?<![\p{L}\p{N}_.~/-])`;
/** … ou une option collée : « -I/home/… ». */
const OPTION = String.raw`(?<=(?<![\p{L}\p{N}-])-[A-Za-z])`;
/** Dossiers personnels nommés par une variable d'environnement. */
const PERSO = '(?:HOME|USERPROFILE|HOMEPATH|APPDATA|LOCALAPPDATA)';
/** Un chemin relatif (« src/lib/x.mjs », « ../x », « et/ou »), une commande (« /clear ») et un motif (« \\d+ ») restent permis. */
const CHEMINS = [
  // dossier personnel écrit par une variable, guillemets compris : $HOME/…, "$HOME"/…, ${env:HOME}/…, %USERPROFILE%\… (la variable seule reste permise)
  new RegExp(String.raw`(?:\$\{(?:env:)?${PERSO}\}|\$(?:env:)?${PERSO}|%${PERSO}%)["']?[\\/]\S*`, 'iu'),
  /\\\\[\p{L}\p{N}][\p{L}\p{N}._$-]+\S*/u, // partage réseau \\serveur\partage
  /(?<![\p{L}\p{N}:/])\/\/[^\s/]+\/[^\s/]\S*/u, // partage réseau écrit //serveur/partage
  /(?<![\p{L}\p{N}])[A-Za-z]:[\\/]\S*/u, // lecteur Windows
  /(?<![\p{L}\p{N}\\])\\[\p{L}\p{N}_.-]{2,}\\\S*/u, // chemin Windows sans lecteur : \Users\nom
  /(?<![\p{L}\p{N}])~(?:[\p{L}_][\p{L}\p{N}_.-]*)?[\\/]\S*/u, // dossier personnel (« ~2/3 » est une fraction)
  ...[
    String.raw`(?:${RACINES})(?![\p{L}\p{N}_-])\S*`, // racine de système, même collée à « > », « = », « : »
    String.raw`(?:run\/(?:user|media|secrets)(?![\p{L}\p{N}_-])|cygdrive\/[^\s/])\S*`, // « /run/123 » et « /run/tests » : une route, une commande
    String.raw`[A-Za-z]\/[^\s/]\S*`, // lecteur Windows vu de Git Bash : /c/Users/…, /d/projets/… (« /g/ » seul est un drapeau)
  ].flatMap((suite) => [AVANT, OPTION].map((avant) => new RegExp(String.raw`${avant}\/${suite}`, 'u'))),
];
/** « https:/hôte » et « https:hôte.tld » : un navigateur les ouvre comme « https://hôte ». « http:80 », « http:proxy » n'en sont pas. */
const SCHEMAS_ABREGES = [/(https?):\/(?=[\p{L}\p{N}])/giu, /(https?):(?=[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,})/giu];
/** Réseaux privés, boucle locale et lien local (RFC 1918, 127/8, 169.254/16) : jamais un numéro de version. */
const IP_PRIVEE = /^(?:10|127|192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))\./;
/**
 * Zéros de tête d'une adresse IPv4 retirés, seule ou portée par une IPv6 : ils ne comptent que sur trois chiffres
 * (« 192.168.001.020 ») — « 01.02.03.04 » et « 12.30.00.000 » sont des numéros. @param {string} candidat
 */
const sansZeros = (candidat) => candidat.replace(/(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d.])/, (quatre) => {
  const nombres = quatre.split('.');
  return nombres.every((n) => n.length === 3 || !/^0\d/.test(n)) ? nombres.map(Number).join('.') : quatre;
});
const HORS_LISTE = 'adresse web hors de la liste permise';

/** Sans les caractères de `fins` en fin de texte. @param {string} t @param {string} fins */
function sansFin(t, fins) {
  let fin = t.length;
  while (fin > 0 && fins.includes(t[fin - 1])) fin -= 1;
  return t.slice(0, fin);
}

/** Sans les caractères de `debuts` en début de texte. @param {string} t @param {string} debuts */
function sansDebut(t, debuts) {
  let debut = 0;
  while (debut < t.length && debuts.includes(t[debut])) debut += 1;
  return t.slice(debut);
}

/** Vrai pour « a.b.tld » : mots à lettres, chiffres et tirets, le dernier d'au moins deux lettres. @param {string} t */
function domaine(t) {
  const mots = t.split('.');
  return mots.length > 1 && mots.every((m) => /^[\p{L}\p{N}-]+$/u.test(m)) && /^\p{L}{2,}$/u.test(mots.at(-1) ?? '') ? (mots.at(-1) ?? '').toLowerCase() : '';
}

/**
 * Première adresse électronique d'un texte, même entourée de « _ » (emphase). « astro@7.4.12 », « eslint@latest »,
 * « @anthropic-ai/sdk » et « wg-quick@wg0.service » n'en sont pas. @param {string} texte @returns {string | undefined}
 */
function courriel(texte) {
  for (const bloc of texte.split(/[^\p{L}\p{N}._%+@-]/u)) {
    const parts = bloc.split('@');
    for (let i = 1; i < parts.length; i += 1) {
      const qui = sansDebut(parts[i - 1], '._%+-');
      const ou = sansFin(parts[i], '.-_%+');
      const fin = domaine(ou);
      if (qui && fin && !UNITES.has(fin)) return `${qui}@${ou}`;
    }
  }
  return undefined;
}

/** Première adresse IP d'un texte ; « db::add » (aucun chiffre) et « version 1.2.3.4 » n'en sont pas. @param {string} texte */
function adresseIp(texte) {
  for (const m of texte.matchAll(CANDIDAT_IP)) {
    const nette = sansZeros(m[0]);
    const sorte = isIP(nette) || isIP(nette.replace(/:\d+$/, ''));
    const version = sorte === 4 && !IP_PRIVEE.test(nette) && texte.slice(0, m.index).trimEnd().toLowerCase().endsWith('version');
    if ((sorte === 4 && !version) || (sorte === 6 && /\d/.test(m[0]))) return m[0];
  }
  return undefined;
}

/** Adresse électronique, adresse IP et (sauf `sansChemin`) chemin absolu d'un texte sans adresse web. @param {string} texte @param {boolean} [sansChemin] */
function autresFormes(texte, sansChemin = false) {
  const out = [];
  const adresse = courriel(texte);
  if (adresse) out.push(`adresse électronique « ${adresse} »`);
  const ip = adresseIp(texte);
  if (ip) out.push(`adresse IP « ${ip} »`);
  const chemin = sansChemin ? undefined : CHEMINS.map((re) => re.exec(texte)).find(Boolean);
  if (chemin) out.push(`chemin absolu « ${chemin[0]} »`);
  return out;
}

/**
 * Ce qu'une adresse web refuse : hôte hors liste, autre protocole que http(s), identifiants ; et, pour un hôte
 * permis, ce que portent son chemin, sa requête et son ancre (autre adresse, e-mail, IP, chemin absolu).
 * @param {string} adresse telle qu'écrite, avec ou sans schéma @returns {string[]}
 */
function problemesAdresse(adresse) {
  const refus = [`${HORS_LISTE} « ${adresse} »`];
  const complete = /^[a-z][a-z\d+.-]*:\/\//i.test(adresse) ? adresse : `https://${adresse}`;
  let u;
  try {
    u = new URL(complete);
  } catch {
    return refus;
  }
  const hote = sansFin(u.hostname, '.');
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return refus;
  if (!HOTES_PERMIS.some((p) => hote === p || hote.endsWith(`.${p}`))) return refus;
  let apres = complete.slice(complete.indexOf('://') + 3);
  try {
    apres = decodeURIComponent(apres);
  } catch { /* « % » isolé : on lit l'adresse telle quelle */ }
  if (apres.includes('://')) return refus;
  const coupe = apres.search(/[?#]/);
  const chemin = (coupe < 0 ? apres : apres.slice(0, coupe)).replaceAll('/', ' ');
  const suite = coupe < 0 ? '' : apres.slice(coupe).replace(/[?#&=;,]/g, ' ');
  return [...autresFormes(chemin, true), ...autresFormes(suite)];
}

/** Vrai pour un hôte écrit sans schéma, suivi d'un chemin ou d'un port : « intranet.exemple.fr/wiki », « nas.local:8080 ». @param {string} jeton */
function hoteNu(jeton) {
  const fin = jeton.search(/[/:]/);
  if (fin <= 0) return false;
  const tld = domaine(jeton.slice(0, fin));
  return tld !== '' && !EXTENSIONS.has(tld) && (jeton[fin] === '/' || /^:\d/.test(jeton.slice(fin)));
}

/** Caractères qu'un lecteur ne voit pas : césure, largeur nulle, marques de sens (Cf), sélecteurs de variante, CGJ… */
const INVISIBLES = /[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;

/**
 * Les lectures d'un texte, chacune jugée : tel qu'un lecteur le voit — caractères de compatibilité ramenés à leur
 * forme courante (« ／ » → « / », « ＠ » → « @ », chiffres pleine largeur ; « … » gardé, il ne devient pas « ... »),
 * caractères invisibles retirés — ; le même où l'espace de largeur nulle, point de coupure de ligne, sépare deux
 * mots ; et tel qu'écrit. Une forme fermée coupée ou déguisée reste ainsi la même forme. @param {string} texte
 */
function lectures(texte) {
  const courant = texte.split('…').map((t) => t.normalize('NFKC')).join('…');
  return [...new Set([courant.replace(INVISIBLES, ''), courant.replaceAll('\u200b', ' ').replace(INVISIBLES, ''), texte])];
}

/** Formes fermées d'une lecture : les adresses web sont jugées d'abord (hôte, puis intérieur), puis retirées. @param {string} lecture */
function formesDe(lecture) {
  const out = [];
  const reste = SCHEMAS_ABREGES.reduce((t, re) => t.replace(re, '$1://'), lecture).replace(ADRESSE_WEB, (brute) => {
    out.push(...problemesAdresse(sansFin(brute, '.,;:!?)]')));
    return ' ';
  });
  for (const jeton of reste.split(/[\s«»"'`<>()[\]{},;]+/u)) {
    if (hoteNu(jeton)) out.push(...problemesAdresse(sansFin(jeton, '.,;:!?)]')));
  }
  return [...out, ...autresFormes(reste)];
}

/** Formes fermées qui rendent un texte impubliable ; vide = aucune. @param {string} texte @returns {string[]} */
export const problemesFormes = (texte) => [...new Set(lectures(texte).flatMap(formesDe))];

// ── Liste privée de noms ────────────────────────────────────────────────────
/** Marque, dans un nom de la liste, la jointure d'un nom composé (« easyJet » : easy + Jet). */
const JOINTURE = '\u001f';

/**
 * Sans casse, sans accent, sans caractère invisible (INVISIBLES), apostrophe droite : « ÉLODIE » et
 * « elodie », « L’Oréal » et « L'Oreal ».
 */
const plier = (/** @type {string} */ t) =>
  t.normalize('NFKD').replace(/\p{M}+/gu, '').replace(INVISIBLES, '').replace(/[\u2018\u2019\u02bc]/g, "'").toLowerCase();

/**
 * Les noms d'une liste privée : un par ligne ; ligne vide, ligne « # … » et fin de ligne « … # … » ignorées.
 * Espace et tiret se valent (« Saint-Gobain » = « Saint Gobain ») ; les mots d'un nom se retrouvent aussi collés ou
 * joints par « _ » ou « . » (« Jean_Martin », « jean.martin », « JeanMartin » : identifiant, nom de fichier).
 * @param {string} texte
 */
export function lireNoms(texte) {
  const noms = texte.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => {
    const sans = l.trim();
    if (sans.startsWith('#')) return '';
    const commentaire = sans.search(/\s#/);
    return commentaire < 0 ? sans : sans.slice(0, commentaire);
  });
  const plies = noms.map((n) => plier(n.normalize('NFC').replace(/(\p{Ll})(?=\p{Lu})/gu, `$1${JOINTURE}`)).replace(/[\s\p{Pd}]+/gu, ' ').trim());
  return [...new Set(plies.filter(Boolean))];
}

/** @param {string} nom nom plié */
function motifNom(nom) {
  const echappe = (/** @type {string} */ m) => m.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  // Entre deux mots d'un nom : des espaces ou des tirets, ou un seul « _ » ou « . » collé, ou rien — jamais « . » puis
  // une espace : « easy. Jet » et « Jean. Martin » sont une fin de phrase.
  const joint = String.raw`(?:[\s\p{Pd}]+|[_.])?`;
  const corps = nom.split(' ').map((mot) => mot.split(JOINTURE).map(echappe).join(joint)).join(joint);
  const bord = (/** @type {string | undefined} */ c) => /[\p{L}\p{N}]/u.test(c ?? '');
  const avant = bord(nom[0]) ? String.raw`(?<![\p{L}\p{N}])` : '';
  const apres = bord(nom.at(-1)) ? String.raw`(?![\p{L}\p{N}])` : '';
  return new RegExp(avant + corps + apres, 'u');
}

/**
 * Noms de la liste privée présents dans un texte, en mot entier. @param {string} texte
 * @param {readonly string[]} noms rendus par lireNoms @returns {string[]}
 */
export function problemesNoms(texte, noms) {
  const plie = plier(texte);
  return noms.filter((n) => motifNom(n).test(plie)).map((n) => `mot de la liste privée de noms « ${n.replaceAll(JOINTURE, '')} »`);
}
