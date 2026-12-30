// L53 — lit le tableau « Relevé » d'un rapport docs/veille-outils/<jour>.md (écrit depuis les réponses de l'API GitHub).
import { readFileSync } from 'node:fs';

const DOSSIER = new URL('../../../docs/veille-outils/', import.meta.url);
export const COLONNES = ['outil', 'dépôt', 'étoiles', 'dernier push', 'licence', 'dernière version', 'verdict', 'constat'];

export const lireRapport = (jour) => readFileSync(new URL(`${jour}.md`, DOSSIER), 'utf8');

/** Lignes du relevé : { outil, dépôt, étoiles (nombre), dernier push, licence, … }. */
export function releveDuRapport(jour) {
  const lignes = lireRapport(jour).split('\n').filter((l) => l.startsWith('| ')).map((l) => l.slice(2, -2).split(' | '));
  const [tete, ...corps] = lignes;
  if (JSON.stringify(tete) !== JSON.stringify(COLONNES)) throw new Error(`${jour} : colonnes inattendues : ${tete}`);
  return corps.map((c) => {
    if (c.length !== COLONNES.length) throw new Error(`${jour} : ligne à ${c.length} colonnes : ${c[0]}`);
    const r = Object.fromEntries(COLONNES.map((k, i) => [k, c[i]]));
    return { ...r, étoiles: Number(r.étoiles) };
  });
}
