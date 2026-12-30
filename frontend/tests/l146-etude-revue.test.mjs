/**
 * L146 — une date de revue s'appuie sur une étude versionnée : pour chaque page revue depuis le 30-12-2026,
 * `docs/etudes/revue-<date>.md` a une section de la page, dont chaque ligne a une source et un résultat de
 * l'ensemble fermé. Données : l'étude et son relevé brut (`revue-<date>-releves.json`), lus tels quels.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';

const DEPUIS = '2026-12-30';
const RESULTATS = ['juste', 'corrigé', 'périmé', 'non vérifiable'];
const dossier = new URL('../../docs/etudes/', import.meta.url);
const ARCHIVE = { ecosystem: { chemin: '/ecosystem/' }, theory: { chemin: '/theory/' }, learning: { chemin: '/learning/' } };

/**
 * Section « ## <titre> (`<chemin>`) » de l'étude, sans les suivantes. Reconnue par son chemin : une page
 * renommée après la revue garde la sienne.
 */
function section(texte, page) {
  return texte.split(/\n(?=## )/).find((bloc) => bloc.split('\n')[0].endsWith(` (\`${page.chemin}\`)`)) ?? null;
}

/** Lignes d'un tableau « | affirmation | source | résultat | note | », sans l'en-tête ni le trait. */
function lignes(sec) {
  return sec.split('\n').filter((l) => l.startsWith('| '))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()))
    .filter((c) => c[2] !== 'Résultat' && !/^-+$/.test(c[0]));
}

/** @returns {string[]} défauts de l'étude pour une page */
export function defauts(texte, page, releve) {
  const sec = section(texte, page);
  if (!sec) return [`${page.chemin} : pas de section`];
  const rangs = lignes(sec);
  const sortie = [];
  if (!rangs.some((c) => c[0].startsWith('http'))) sortie.push(`${page.chemin} : aucun lien contrôlé`);
  if (!rangs.some((c) => !c[0].startsWith('http'))) sortie.push(`${page.chemin} : aucune affirmation contrôlée`);
  const codes = new Map(releve.liens.map((l) => [l.url, l.code]));
  for (const c of rangs) {
    if (c.length !== 4) { sortie.push(`${c[0]} : ${c.length} colonnes au lieu de 4`); continue; }
    if (!c[1]) sortie.push(`${c[0]} : sans source`);
    if (!RESULTATS.includes(c[2])) sortie.push(`${c[0]} : résultat « ${c[2]} »`);
    if (c[0].startsWith('http') && !codes.has(c[0])) sortie.push(`${c[0]} : absent du relevé brut`);
    else if (c[0].startsWith('http') && !c[3].startsWith(`code ${codes.get(c[0])}`)) sortie.push(`${c[0]} : code différent du relevé`);
  }
  return sortie;
}

const lire = (date) => ({
  texte: readFileSync(new URL(`revue-${date}.md`, dossier), 'utf8'),
  releve: JSON.parse(readFileSync(new URL(`revue-${date}-releves.json`, dossier), 'utf8')),
});

test('chaque page revue depuis le 30-12-2026 a une étude complète', () => {
  const pages = Object.values(PAGES_REVUES).filter((p) => p.derniereRevue >= DEPUIS);
  assert.ok(pages.length > 0, 'au moins une page revue depuis le 30-12-2026');
  for (const p of pages) {
    assert.ok(existsSync(new URL(`revue-${p.derniereRevue}.md`, dossier)), `${p.chemin} : étude du ${p.derniereRevue} absente`);
    const { texte, releve } = lire(p.derniereRevue);
    assert.deepEqual(defauts(texte, p, releve), []);
  }
});

test('le contrôle voit chaque défaut d’une étude', () => {
  const page = ARCHIVE.theory;
  const { texte, releve } = lire(DEPUIS);
  const sec = section(texte, page);
  const premier = lignes(sec).find((c) => c[0].startsWith('http'));
  const refait = (avant, apres) => defauts(texte.replace(sec, sec.replace(avant, apres)), page, releve);
  assert.equal(defauts(texte.replace(sec, ''), page, releve).length, 1);
  assert.equal(refait('| juste |', '| vérifié |').length, 1);
  assert.equal(refait(`| ${premier[0]} | ${premier[1]} |`, `| ${premier[0]} |  |`).length, 1);
  assert.equal(refait(`| ${premier[0]} |`, '| https://exemple.fr/jamais-ouvert |').length, 1);
  assert.equal(refait(`| code ${releve.liens.find((l) => l.url === premier[0]).code}`, '| code 404').length, 1);
});

// Ce que la revue du 30-12 avait à couvrir, figé : une actualité ou une source ajoutée ou renommée depuis
// relève de l'étude suivante, pas de cette archive.
const SOURCES_RELUES = [
  'Anthropic Newsroom', 'Anthropic Engineering', 'Claude Code Documentation', 'Simon Willison\'s Weblog',
  'Latent Space', 'Every — Chain of Thought', 'Every — Source Code', 'Hamel\'s Blog', 'Eugene Yan',
  'Chip Huyen — Blog', 'AINews (Latent Space)', 'Jay Alammar — Illustrated Guides', 'The Bearded Bear',
];
const ACTUALITES_RELUES = [
  '2026-12-30 : AINews paraît désormais chez Latent Space',
  '2026-12-21 : Claude Opus 5.6 et Sonnet 5.6 remplacent les 5.5',
  '2026-12-21 : Claude Code 2.1.354 : Opus 5.6 et Sonnet 5.6 par défaut',
  '2026-12-16 : Claude Code 2.1.349 : jusqu’à 64 sous-agents à la fois',
  '2026-12-15 : Claude Code 2.1.348 : MEMORY.md n’est plus une consigne stricte',
  '2026-12-04 : Claude Code 2.1.337 : installer un plugin depuis une adresse git',
  '2026-11-22 : Claude Fable 5.2 en tête des modèles de la documentation',
  '2026-11-22 : Sur le radar : Omnara, alternative libre aux Managed Agents',
  '2026-11-20 : Claude Code 2.1.330 : graphiques easel et /loop sur 30 jours',
  '2026-11-19 : Claude Code 2.1.329 : /tasks montre tâches planifiées, réveils et fourches',
  '2026-11-19 : Claude Code 2.1.328 : un hook mcp_tool en échec peut bloquer l’action',
  '2026-11-17 : Claude Code 2.1.327 : claude mcp add-json lit le JSON sur l’entrée standard',
  '2026-11-15 : Article : ce que coûtent vraiment les sous-agents en quota',
  '2026-11-12 : Article : un harness planificateur, générateur, évaluateur',
];

/** Actualités et sources relues sans ligne d'affirmation dans l'étude. @returns {string[]} */
export function oublis(texte, news, sources) {
  const de = (page) => lignes(section(texte, page)).filter((c) => !c[0].startsWith('http'));
  const eco = de(ARCHIVE.ecosystem);
  const appr = de(ARCHIVE.learning);
  return [
    ...news.filter((a) => !eco.some((c) => c[0] === `Actualité du ${a}`)),
    ...sources.filter((nom) => !appr.some((c) => c[0].startsWith(`${nom} : `))),
  ];
}

test('chaque actualité et chaque source d’apprentissage relue le 30-12 a sa ligne dans l’étude', () => {
  const { texte } = lire(DEPUIS);
  assert.deepEqual(oublis(texte, ACTUALITES_RELUES, SOURCES_RELUES), []);
  const ligne = texte.split('\n').find((l) => l.startsWith(`| ${SOURCES_RELUES[0]} : `));
  assert.deepEqual(oublis(texte.replace(ligne, ''), ACTUALITES_RELUES, SOURCES_RELUES), [SOURCES_RELUES[0]]);
  assert.deepEqual(oublis(texte, ['2026-11-12 : Titre jamais relu'], []), ['2026-11-12 : Titre jamais relu']);
});
