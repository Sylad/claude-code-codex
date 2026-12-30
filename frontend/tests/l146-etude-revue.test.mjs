/**
 * L146 — une date de revue s'appuie sur une étude versionnée : pour chaque page revue depuis le 30-12-2026,
 * `docs/etudes/revue-<date>.md` a une section de la page, dont chaque ligne a une source et un résultat de
 * l'ensemble fermé. Données : l'étude et son relevé brut (`revue-<date>-releves.json`), lus tels quels.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';
import { actualites } from '../src/data/veille-ecosysteme.mjs';
import { learningEntries as resources } from '../src/data/learning.ts';

const DEPUIS = '2026-12-30';
const RESULTATS = ['juste', 'corrigé', 'périmé', 'non vérifiable'];
const dossier = new URL('../../docs/etudes/', import.meta.url);

/** Section « ## <titre> (`<chemin>`) » de l'étude, sans les suivantes. */
function section(texte, page) {
  const debut = texte.indexOf(`\n## ${page.titre} (\`${page.chemin}\`)\n`);
  if (debut < 0) return null;
  const fin = texte.indexOf('\n## ', debut + 4);
  return texte.slice(debut, fin < 0 ? undefined : fin);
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
  const page = PAGES_REVUES.theory;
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

/** Actualités et sources publiées sans ligne d'affirmation dans l'étude. @returns {string[]} */
export function oublis(texte, news, sources) {
  const de = (page) => lignes(section(texte, page)).filter((c) => !c[0].startsWith('http'));
  const eco = de(PAGES_REVUES.ecosystem);
  const appr = de(PAGES_REVUES.learning);
  return [
    ...news.filter((a) => !eco.some((c) => c[0] === `Actualité du ${a.date} : ${a.titre}`)).map((a) => a.titre),
    ...sources.filter((r) => !appr.some((c) => c[0].startsWith(`${r.name} : `))).map((r) => r.name),
  ];
}

test('chaque actualité et chaque source d’apprentissage publiée a sa ligne dans l’étude', () => {
  const { texte } = lire(DEPUIS);
  // Une actualité ajoutée après cette étude relève de l'étude suivante.
  const news = actualites.filter((a) => a.date <= DEPUIS);
  assert.ok(news.length > 0 && resources.length > 0);
  assert.deepEqual(oublis(texte, news, resources), []);
  const ligne = texte.split('\n').find((l) => l.startsWith(`| ${resources[0].name} : `));
  assert.deepEqual(oublis(texte.replace(ligne, ''), news, resources), [resources[0].name]);
  assert.deepEqual(oublis(texte, [{ ...news[0], titre: 'Titre jamais relu' }], []), ['Titre jamais relu']);
});
