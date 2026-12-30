/**
 * L142 — leçons publiques de la page /ce-qu-on-apprend/. Source : un fichier JSON Lines (lecons-publiques.jsonl),
 * une leçon par ligne, champs fixes. Rien n'est deviné ni réécrit.
 *
 * Trois gardes, aucune ne devine un nom propre dans un texte libre :
 * 1. relecture — une leçon n'est publiée que si son champ `relu` vaut l'empreinte SHA-256 de ses champs publiés
 *    (`empreinte`). Champ absent ou empreinte différente (texte changé depuis la relecture) : elle attend, les
 *    autres sont publiées ;
 * 2. formes fermées (`problemesFormes`, lecons-formes.mjs) — adresse électronique, adresse IP, chemin absolu (Unix,
 *    `~`, lecteur Windows, partage réseau), adresse web hors de HOTES_PERMIS : la ligne est refusée ;
 * 3. liste privée de noms (`problemesNoms`), lue hors du dépôt par le script : la ligne est refusée.
 * Une leçon écrite deux fois est refusée aussi : jamais deux cartes pour une leçon.
 *
 * Module pur (aucune lecture de fichier) : lu par scripts/lecons.mjs (production du JSON), par
 * scripts/lecons-relire.mjs (relecture) et par la page (contrôle au build, gardes 1 et 2 seulement).
 */
import { createHash } from 'node:crypto';
import { problemesFormes, problemesNoms } from './lecons-formes.mjs';

export { HOTES_PERMIS, lireNoms, problemesFormes, problemesNoms } from './lecons-formes.mjs';

/** @typedef {{ date: string, regle: string, quand: string, mecanisme: string, chiffre: string, relu?: string }} Lecon */
/** @typedef {{ releve: string, lecons: Lecon[] }} Releve */
/** @typedef {{ n: number, brut: string, o?: unknown, problemes: string[] }} Ligne */

export const TEXTES = /** @type {const} */ (['regle', 'quand', 'mecanisme', 'chiffre']);
/** Champs publiés : ceux que l'empreinte couvre. */
export const PUBLIES = /** @type {const} */ (['date', ...TEXTES]);
export const CHAMPS = /** @type {const} */ ([...PUBLIES, 'relu']);
/** Fenêtre publiée, jour du relevé compris. */
export const JOURS = 30;
/** Jour calendaire « AAAA-MM-JJ » qui existe. @param {unknown} v @returns {v is string} */
export function estJour(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Le jour d'aujourd'hui, heure de Paris. */
export const aujourdHui = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());

/** Jours écoulés de `a` à `b`. @param {string} a @param {string} b */
const ecart = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/**
 * Empreinte d'une leçon : SHA-256 (hexadécimal) de ses champs publiés, dans l'ordre regle, quand, mecanisme,
 * chiffre, date. Le moindre caractère changé donne une autre empreinte.
 * @param {Pick<Lecon, 'date' | 'regle' | 'quand' | 'mecanisme' | 'chiffre'>} l
 */
export const empreinte = (l) =>
  createHash('sha256').update(JSON.stringify([l.regle, l.quand, l.mecanisme, l.chiffre, l.date])).digest('hex');

// ── Une leçon ───────────────────────────────────────────────────────────────
/** @param {Record<string, unknown>} o @param {string} champ @param {readonly string[]} noms @returns {string[]} */
function problemesTexte(o, champ, noms) {
  if (!(champ in o)) return [`champ « ${champ} » manquant`];
  const v = o[champ];
  if (typeof v !== 'string' || !v.trim()) return [`champ « ${champ} » vide ou qui n'est pas un texte`];
  return [...problemesFormes(v), ...problemesNoms(v, noms)].map((p) => `champ « ${champ} » : ${p}`);
}

/** @param {Record<string, unknown>} o @param {string} jour @returns {string[]} */
function problemesDate(o, jour) {
  if (!('date' in o)) return ['champ « date » manquant'];
  if (!estJour(o.date)) return [`date « ${o.date} » invalide (attendu : AAAA-MM-JJ)`];
  return ecart(o.date, jour) < 0 ? [`date « ${o.date} » après le jour du relevé (${jour})`] : [];
}

/**
 * Ce qui fait refuser une leçon, relecture mise à part ; vide = acceptable.
 * @param {unknown} o @param {string} jour @param {readonly string[]} [noms] liste privée (aucune au build)
 * @returns {string[]}
 */
export function problemesLecon(o, jour, noms = []) {
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return ['pas un objet JSON'];
  const lecon = /** @type {Record<string, unknown>} */ (o);
  const inconnus = Object.keys(lecon).filter((k) => !(/** @type {readonly string[]} */ (CHAMPS)).includes(k));
  return [
    ...inconnus.map((k) => `champ inconnu « ${k} » (permis : ${CHAMPS.join(', ')})`),
    ...problemesDate(lecon, jour),
    ...TEXTES.flatMap((c) => problemesTexte(lecon, c, noms)),
  ];
}

const INCONNUE = 'relecture inconnue (champ « relu » qui n’est pas une empreinte)';

/**
 * État de relecture, lu dans le seul champ `relu` : absent, jamais relue ; empreinte du texte, relue ; autre
 * empreinte, modifiée depuis ; toute autre valeur ne dit rien : état inconnu. Seule « relue » publie.
 * @param {{ relu?: unknown } & Pick<Lecon, 'date' | 'regle' | 'quand' | 'mecanisme' | 'chiffre'>} l
 */
export function etatRelecture(l) {
  if (!('relu' in l)) return 'jamais relue';
  if (typeof l.relu !== 'string' || !/^[\da-f]{64}$/.test(l.relu)) return INCONNUE;
  return l.relu === empreinte(l) ? 'relue' : 'modifiée depuis sa relecture';
}

/** Les leçons écrites plusieurs fois : pour chaque rang (à partir de 1), les autres rangs de la même leçon. @param {Lecon[]} lecons */
function doublons(lecons) {
  /** @type {Map<string, number[]>} */
  const rangs = new Map();
  lecons.forEach((l, i) => rangs.set(empreinte(l), [...(rangs.get(empreinte(l)) ?? []), i]));
  return lecons.map((l, i) => (rangs.get(empreinte(l)) ?? []).filter((r) => r !== i));
}

// ── La source ───────────────────────────────────────────────────────────────
/** Les lignes non vides de la source, lues et contrôlées. @param {string} source @param {string} jour @param {readonly string[]} [noms] @returns {Ligne[]} */
export function lireSource(source, jour, noms = []) {
  return source.replace(/^\uFEFF/, '').split('\n')
    .map((brut, i) => ({ brut, n: i + 1 }))
    .filter((l) => l.brut.trim())
    .map((l) => {
      try {
        const o = JSON.parse(l.brut);
        return { ...l, o, problemes: problemesLecon(o, jour, noms) };
      } catch {
        return { ...l, problemes: ['JSON illisible'] };
      }
    });
}

/**
 * Le contenu de la page d'après la source : leçons RELUES des JOURS derniers jours, la plus récente en tête (à
 * date égale, l'ordre du fichier), et celles qui attendent leur relecture. Lève une erreur qui liste toutes les
 * lignes refusées ; sans liste privée de noms, rien n'est ajouté.
 * @param {string} source @param {string} jour jour du relevé @param {readonly string[]} noms rendus par lireNoms
 * @returns {{ releve: Releve, attente: { n: number, etat: string, regle: string }[] }}
 */
export function produire(source, jour, noms) {
  if (!Array.isArray(noms) || noms.length === 0) throw new Error('liste privée de noms absente ou vide : aucune leçon ne peut être ajoutée');
  const lignes = lireSource(source, jour, noms);
  if (lignes.length === 0) throw new Error('aucune leçon dans la source');
  const refus = lignes.flatMap((l) => l.problemes.map((p) => `ligne ${l.n} : ${p}`));
  if (refus.length > 0) throw new Error(refus.join('\n'));
  const lues = lignes.map((l) => ({ n: l.n, lecon: /** @type {Lecon} */ (l.o) })).map((l) => ({ ...l, etat: etatRelecture(l.lecon) }));
  const memes = doublons(lues.map((l) => l.lecon)).flatMap((autres, i) => (autres.length > 0 && autres[0] > i ? [[i, ...autres].map((r) => lues[r].n)] : []));
  if (memes.length > 0) throw new Error(memes.map((ns) => `lignes ${ns.join(' et ')} : la même leçon est écrite plusieurs fois, en retirer une`).join('\n'));
  const lecons = lues
    .filter((l) => l.etat === 'relue' && ecart(l.lecon.date, jour) < JOURS)
    .map((l) => l.lecon)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ date, regle, quand, mecanisme, chiffre, relu }) => ({ date, regle, quand, mecanisme, chiffre, relu }));
  const attente = lues.filter((l) => l.etat !== 'relue').map((l) => ({ n: l.n, etat: l.etat, regle: l.lecon.regle }));
  return { releve: { releve: jour, lecons }, attente };
}

// ── Relecture ───────────────────────────────────────────────────────────────
/**
 * Les lignes qui ne sont pas publiables en l'état : non relues, modifiées depuis, ou refusées.
 * @param {string} source @param {string} jour
 * @returns {{ n: number, o: unknown, problemes: string[], etat?: string, empreinte?: string }[]}
 */
export function enAttente(source, jour) {
  const lignes = lireSource(source, jour);
  const saines = lignes.filter((l) => l.problemes.length === 0);
  const memes = new Map(doublons(saines.map((l) => /** @type {Lecon} */ (l.o))).map((autres, i) => [saines[i].n, autres.map((r) => saines[r].n)]));
  return lignes.flatMap((l) => {
    if (l.problemes.length > 0) return [{ n: l.n, o: l.o ?? l.brut.trim(), problemes: l.problemes }];
    const lecon = /** @type {Lecon} */ (l.o);
    const autres = memes.get(l.n) ?? [];
    // Écrite plusieurs fois : aucune empreinte à poser, la commande échouerait ; on dit quoi retirer.
    if (autres.length > 0) return [{ n: l.n, o: lecon, problemes: [`même leçon que la ligne ${autres.join(' et ')}`], etat: 'écrite plusieurs fois, en retirer une' }];
    const etat = etatRelecture(lecon);
    return etat === 'relue' ? [] : [{ n: l.n, o: lecon, problemes: [], etat, empreinte: empreinte(lecon) }];
  });
}

/**
 * La source où UNE leçon, désignée par l'empreinte qu'on vient de lire, porte `relu`. Les autres lignes restent
 * telles quelles, à l'octet près. Refuse une empreinte qui ne désigne aucune leçon en attente (le texte a pu
 * changer depuis l'affichage), qui en désigne plusieurs, ou une leçon déjà relue.
 * @param {string} source @param {string} voulue @param {string} jour @returns {{ texte: string, n: number }}
 */
export function poserRelu(source, voulue, jour) {
  if (!/^[\da-f]{64}$/.test(voulue)) throw new Error(`« ${voulue} » n'est pas une empreinte (64 chiffres hexadécimaux)`);
  const saines = lireSource(source, jour).filter((l) => l.problemes.length === 0).map((l) => ({ n: l.n, lecon: /** @type {Lecon} */ (l.o) }));
  const visees = saines.filter((l) => empreinte(l.lecon) === voulue);
  if (visees.length === 0) throw new Error('aucune leçon publiable ne porte cette empreinte : son texte a pu changer depuis l’affichage, réafficher les leçons à relire');
  if (visees.length > 1) throw new Error(`lignes ${visees.map((l) => l.n).join(' et ')} : la même leçon est écrite plusieurs fois, en retirer une`);
  const { n, lecon } = visees[0];
  if (etatRelecture(lecon) === 'relue') throw new Error(`ligne ${n} : leçon déjà relue, rien à écrire`);
  const { date, regle, quand, mecanisme, chiffre } = lecon;
  const lignes = source.split('\n');
  const finDeLigne = lignes[n - 1].endsWith('\r') ? '\r' : '';
  lignes[n - 1] = `${n === 1 && source.startsWith('\uFEFF') ? '\uFEFF' : ''}${JSON.stringify({ date, regle, quand, mecanisme, chiffre, relu: voulue })}${finDeLigne}`;
  return { texte: lignes.join('\n'), n };
}

/** Texte affiché : « » et un nombre ne se séparent pas du mot voisin en fin de ligne. @param {string} t */
export const lier = (t) => t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/(\d) (?=\p{L})/gu, '$1\u00a0');

/**
 * Contrôle du JSON versionné, au build : formes fermées, relecture, fenêtre des JOURS jours et une seule carte par
 * leçon — sans la liste privée (la CI ne l'a pas). @param {Releve} r @returns {string[]}
 */
export function problemesReleve(r) {
  if (!estJour(r?.releve) || !Array.isArray(r.lecons)) return ['relevé illisible'];
  const memes = r.lecons.every((l) => problemesLecon(l, r.releve).length === 0) ? doublons(r.lecons) : [];
  return r.lecons.flatMap((l, i) => {
    const problemes = problemesLecon(l, r.releve);
    if (problemes.length > 0) return problemes.map((p) => `leçon ${i + 1} : ${p}`);
    if (etatRelecture(l) !== 'relue') problemes.push(`${etatRelecture(l)} (champ « relu » absent ou différent de l'empreinte)`);
    if (ecart(l.date, r.releve) >= JOURS) problemes.push(`date « ${l.date} » hors des ${JOURS} derniers jours au ${r.releve}`);
    if (memes[i]?.length > 0 && memes[i][0] < i) problemes.push(`même leçon que la leçon ${memes[i][0] + 1}`);
    return problemes.map((p) => `leçon ${i + 1} : ${p}`);
  });
}
