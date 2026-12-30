// L142 — ce que partagent scripts/lecons.mjs et scripts/lecons-relire.mjs : la commande à conseiller, écrite
// pour être rejouée telle quelle depuis n'importe quel dossier, et l'écriture d'un fichier sans état intermédiaire.
import { realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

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
