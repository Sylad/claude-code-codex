// L142 — ce que partagent scripts/lecons.mjs et scripts/lecons-relire.mjs : la commande à conseiller, écrite
// pour être rejouée telle quelle depuis n'importe quel dossier, et l'écriture d'un fichier sans état intermédiaire.
import { closeSync, openSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { poserRelu } from '../src/lib/lecons.mjs';

export const RACINE = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]$/, '');

/** Un argument recopiable dans un shell. @param {string} s */
export const citer = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`);

/** @param {string} script nom du script de frontend/scripts @param {string[]} args */
export const commande = (script, ...args) =>
  [resolve(RACINE, 'scripts/avec-node.sh'), 'node', resolve(RACINE, 'frontend/scripts', script), ...args].map(citer).join(' ');

/** Vrai si le fichier est dans le dépôt (liens suivis). @param {string} fichier chemin d'un fichier qui existe */
export function dansLeDepot(fichier) {
  const rel = relative(realpathSync(RACINE), realpathSync(fichier));
  return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

/** Écrit puis renomme : la cible est l'ancien contenu ou le nouveau, jamais un fichier à moitié écrit. @param {string} cible @param {string} texte @param {number} [mode] */
export function ecrire(cible, texte, mode) {
  const provisoire = `${cible}.${process.pid}.tmp`;
  writeFileSync(provisoire, texte, mode === undefined ? {} : { mode });
  renameSync(provisoire, cible);
}

/** Droits d'un fichier, à garder quand on le réécrit. @param {string} fichier */
export const droits = (fichier) => statSync(fichier).mode & 0o777;

/**
 * Pose `relu` sur UNE leçon de la source. Une seule relecture écrit à la fois (verrou « <source>.verrou », créé en
 * exclusivité, retiré à la fin) ; la source est relue juste avant l'écriture : si elle a bougé, rien n'est écrit.
 * @param {string} source @param {string} voulue empreinte lue à l'affichage @param {string} jour
 * @param {() => void} [avantEcriture] pour les tests : ce qui se passe entre la lecture et l'écriture
 * @returns {number} le numéro de la ligne marquée
 */
export function marquerRelue(source, voulue, jour, avantEcriture = () => {}) {
  const cible = realpathSync(source);
  const verrou = `${cible}.verrou`;
  try {
    closeSync(openSync(verrou, 'wx'));
  } catch (e) {
    if (/** @type {NodeJS.ErrnoException} */ (e).code !== 'EEXIST') throw e;
    throw new Error(`une autre relecture écrit cette source (verrou « ${verrou} ») : réessayer ; s'il reste d'un appel interrompu, le supprimer`, { cause: e });
  }
  try {
    const lu = readFileSync(cible, 'utf8');
    const { texte, n } = poserRelu(lu, voulue, jour);
    avantEcriture();
    if (readFileSync(cible, 'utf8') !== lu) throw new Error('la source a changé pendant l’appel : rien n’est écrit, réafficher les leçons à relire');
    ecrire(cible, texte, droits(cible));
    return n;
  } finally {
    rmSync(verrou, { force: true });
  }
}
