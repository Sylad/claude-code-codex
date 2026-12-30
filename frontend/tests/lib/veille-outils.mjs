// L53 — lit le tableau « Relevé » d'un rapport docs/veille-outils/<jour>.md (écrit depuis les réponses de l'API GitHub).
import { readFileSync } from 'node:fs';

const DOSSIER = new URL('../../../docs/veille-outils/', import.meta.url);
export const COLONNES = ['outil', 'dépôt', 'étoiles', 'dernier push', 'licence', 'dernière version', 'verdict', 'constat'];

export const lireRapport = (jour) => readFileSync(new URL(`${jour}.md`, DOSSIER), 'utf8');

/** Lignes du tableau d'une section « ## <titre> » du rapport (les autres tableaux du rapport ne s'y mêlent pas). */
function tableau(jour, titre, colonnes) {
  const section = lireRapport(jour).split('\n## ').find((s) => s.startsWith(`${titre}\n`));
  if (!section) throw new Error(`${jour} : section « ${titre} » absente`);
  const [tete, ...corps] = section.split('\n').filter((l) => l.startsWith('| ')).map((l) => l.slice(2, -2).split(' | '));
  if (JSON.stringify(tete) !== JSON.stringify(colonnes)) throw new Error(`${jour} : colonnes inattendues : ${tete}`);
  return corps.map((c) => {
    if (c.length !== colonnes.length) throw new Error(`${jour} : ligne à ${c.length} colonnes : ${c[0]}`);
    return Object.fromEntries(colonnes.map((k, i) => [k, c[i]]));
  });
}

/** Lignes du relevé : { outil, dépôt, étoiles (nombre), dernier push, licence, … }. */
export const releveDuRapport = (jour) => tableau(jour, 'Relevé', COLONNES).map((r) => ({ ...r, étoiles: Number(r.étoiles) }));

// Motif d'un verdict confronté à la documentation de l'éditeur : liste fermée, une ligne par outil, source citée.
export const COLONNES_MOTIFS = ['outil', 'source', 'ce que dit la source', 'suite'];
export const motifsRevus = (jour) => tableau(jour, 'Motifs revérifiés chez l’éditeur', COLONNES_MOTIFS);

// Adresses relevées mortes (404) ou déplacées le 30-12-2026 (rapport du jour, « Liens »).
const PERDUES = ['github.com/mibayy/tsbench', 'polyformproject.org/licenses/noncommercial/1.0.0/', 'github.com/starbased-co',
  'github.com/ryoppippi/ccusage', 'claude-mem.ai', 'hermes-agent.nousresearch.com'];
const NOM = /[\w-]/;

/** Adresses perdues citées dans un texte, sans égard à la casse, à `www.` ni à la suite de l'adresse. */
export function adressesPerdues(texte) {
  const t = texte.toLowerCase();
  return PERDUES.filter((u) => {
    for (let i = t.indexOf(u); i >= 0; i = t.indexOf(u, i + 1)) {
      const suite = t[i + u.length] ?? '';
      if (!NOM.test(t[i - 1] ?? '') && (u.endsWith('/') || !NOM.test(suite))) return true;
    }
    return false;
  });
}
