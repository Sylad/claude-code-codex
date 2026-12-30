// L53 — lit le tableau « Relevé » d'un rapport docs/veille-outils/<jour>.md (écrit depuis les réponses de l'API GitHub).
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { testedTools, TOOLS_SURVEYED_AT } from '../../src/data/tools-tested.ts';
import { PAGES_REVUES } from '../../src/lib/revue-contenu.mjs';

const DOSSIER = new URL('../../../docs/veille-outils/', import.meta.url);
export const COLONNES = ['outil', 'dépôt', 'étoiles', 'dernier push', 'licence', 'dernière version', 'verdict', 'constat'];

export const lireRapport = (jour) => readFileSync(new URL(`${jour}.md`, DOSSIER), 'utf8');

/**
 * Lignes du tableau d'une section « ## <titre> » d'un rapport (les autres tableaux ne s'y mêlent pas).
 * Format strict, sinon erreur : une cellule ne se devine pas. Ligne `| a | b |` sans espace en fin, cellules non vides
 * séparées par « | », séparateur en 2e ligne ; un bloc de code de la section n'est pas lu.
 */
export function tableauDe(texte, titre, colonnes, nom = 'rapport') {
  const section = texte.split('\n## ').find((s) => s.startsWith(`${titre}\n`));
  if (!section) throw new Error(`${nom} : section « ${titre} » absente`);
  let code = false;
  const lignes = section.split('\n').filter((l) => {
    if (l.trimStart().startsWith('```')) code = !code;
    return !code && l.trimStart().startsWith('|');
  });
  const cellules = (l) => {
    if (!l.startsWith('| ') || !l.endsWith(' |')) throw new Error(`${nom} : ligne de tableau mal formée : « ${l} »`);
    const c = l.slice(2, -2).split(' | ');
    if (c.some((x) => x === '' || x !== x.trim())) throw new Error(`${nom} : cellule vide ou bordée d’espaces : « ${l} »`);
    return c;
  };
  if (lignes.length < 2 || !/^\|( ?:?-+:? ?\|)+$/.test(lignes[1])) throw new Error(`${nom} : « ${titre} » sans tableau (en-tête puis séparateur)`);
  const tete = cellules(lignes[0]);
  if (JSON.stringify(tete) !== JSON.stringify(colonnes)) throw new Error(`${nom} : colonnes inattendues : ${tete}`);
  return lignes.slice(2).map((l) => {
    const c = cellules(l);
    if (c.length !== colonnes.length || c.every((x) => /^:?-+:?$/.test(x))) throw new Error(`${nom} : ligne à ${c.length} colonnes ou second séparateur : « ${l} »`);
    return Object.fromEntries(colonnes.map((k, n) => [k, c[n]]));
  });
}
const tableau = (jour, titre, colonnes) => tableauDe(lireRapport(jour), titre, colonnes, jour);

/** Lignes du relevé : { outil, dépôt, étoiles (nombre), dernier push, licence, … }. */
export const releveDuRapport = (jour) => tableau(jour, 'Relevé', COLONNES).map((r) => ({ ...r, étoiles: Number(r.étoiles) }));

// Ce qui a été relu chez l'éditeur : liste fermée, une ligne par outil, source citée. « motif » est un champ fixe :
// « réécrit » (le motif du verdict a été confronté à la source et réécrit) ou « hors motif » (un autre fait corrigé).
export const COLONNES_MOTIFS = ['outil', 'motif', 'source', 'ce que dit la source', 'suite'];
export const MOTIFS = ['réécrit', 'hors motif'];
export const motifsRevus = (jour) => tableau(jour, 'Motifs revérifiés chez l’éditeur', COLONNES_MOTIFS);

// Textes du site relus avec ces sources : chacun a son empreinte au rapport. Un texte qui change après la relecture
// ne se juge pas par des mots cherchés dedans (trop large ici, trop étroit là) : il se relit, puis l'empreinte suit.
export const COLONNES_TEXTES = ['texte', 'empreinte'];
export const textesRelus = (jour) => tableau(jour, 'Textes relus', COLONNES_TEXTES);

/** Texte désigné par son nom fixe : « fiche <id> », « étude <nom> » (src/pages/case-studies/<nom>.astro), « encart de revue ». */
export function texteRelu(nom) {
  const [sorte, id] = nom.split(' ');
  if (nom === 'encart de revue') return JSON.stringify(PAGES_REVUES.outils);
  if (sorte === 'fiche' && testedTools.some((t) => t.id === id)) return JSON.stringify(testedTools.find((t) => t.id === id));
  if (sorte === 'étude' && /^[a-z0-9-]+$/.test(id ?? '')) return readFileSync(new URL(`../../src/pages/case-studies/${id}.astro`, import.meta.url), 'utf8');
  throw new Error(`texte relu inconnu : « ${nom} »`);
}
export const empreinte = (texte) => createHash('sha256').update(texte).digest('hex').slice(0, 12);

// Joué seul, écrit le tableau « Textes relus » à jour pour le rapport du dernier relevé :
//   cd frontend && ../scripts/avec-node.sh node tests/lib/veille-outils.mjs
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`| ${COLONNES_TEXTES.join(' | ')} |\n|---|---|`);
  for (const { texte } of textesRelus(TOOLS_SURVEYED_AT)) console.log(`| ${texte} | ${empreinte(texteRelu(texte))} |`);
}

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
