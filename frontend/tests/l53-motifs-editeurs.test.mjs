// L53 (2e passe, revue Codex, puis relecture) — le motif d'un verdict se relit chez l'éditeur, pas dans la fiche précédente.
// Données : le rapport docs/veille-outils/2026-12-30.md (sections « Relevé », « Motifs revérifiés chez l’éditeur » et
// « Textes relus » ; sources lues le 30-12-2026 : annonce de bloop, FAQ et README de claude-context, pages PyPI de
// superclaude 4.3.1 et claude-ccproxy 1.2.0, README et docs/USAGE.md de code-review-graph v2.4.0.1, manifeste du
// plugin claude-code-setup) et les vraies fiches, études et encart de revue du site.
// Moyen : un texte relu n'est pas jugé par des mots cherchés dedans (une reformulation fausse passait, une vraie
// tombait) : son empreinte est au rapport, tout changement demande une relecture. Les phrases fausses de la revue,
// nommées une à une, restent refusées telles quelles (preuve de chaque cas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';
import { COLONNES_MOTIFS, MOTIFS, empreinte, lireRapport, motifsRevus, releveDuRapport, tableauDe, texteRelu, textesRelus } from './lib/veille-outils.mjs';

const JOUR = '2026-12-30'; // le rapport de la revue : un document daté, qui ne suit pas le relevé suivant
const fiche = (id) => testedTools.find((t) => t.id === id).description;
const etude = (nom) => readFileSync(new URL(`../src/pages/case-studies/${nom}.astro`, import.meta.url), 'utf8');
const ligne = (id) => releveDuRapport(JOUR).find((l) => l.outil === id);
const section = (jour, titre) => lireRapport(jour).split('\n## ').find((x) => x.startsWith(`${titre}\n`));
// Rendent les fautes (phrases fausses encore là, textes hors de la liste relue) : l'assertion reste dans le test.
const encore = (texte, ...faux) => faux.filter((f) => texte.includes(f));
const nonRelus = (...noms) => noms.filter((n) => !textesRelus(JOUR).some((t) => t.texte === n));

test('L53 — motifs revérifiés du dernier rapport : champ « motif » fermé, source chez l’éditeur, constat au relevé', () => {
  const releve = releveDuRapport(TOOLS_SURVEYED_AT);
  const motifs = motifsRevus(TOOLS_SURVEYED_AT);
  assert.equal(new Set(motifs.map((m) => m.outil)).size, motifs.length, 'un outil deux fois');
  for (const m of motifs) {
    const l = releve.find((x) => x.outil === m.outil);
    assert.ok(l, `${m.outil} : hors du relevé`);
    assert.ok(MOTIFS.includes(m.motif), `${m.outil} : motif « ${m.motif} » hors de ${MOTIFS}`);
    assert.notEqual(l.constat, 'inchangé', `${m.outil} : relu chez l’éditeur mais constat « inchangé »`);
    for (const s of m.source.split(' ; ')) {
      assert.match(s, /^<https:\/\/[^\s<>]+>$/, `${m.outil} : source ${s}`);
      const u = new URL(s.slice(1, -1));
      // Une source GitHub est le dépôt relevé pour cet outil, pas un tiers.
      if (u.hostname === 'github.com') assert.equal(u.pathname.split('/').slice(1, 3).join('/'), l['dépôt'], m.outil);
    }
  }
  // « inchangé » est une valeur réservée du constat : seule, ou pas du tout (« Inchangé. », « inchangé (étoiles) » refusés).
  for (const l of releve) if (/inchang/i.test(l.constat)) assert.equal(l.constat, 'inchangé', `${l.outil} : constat`);
});

test('L53 — les nombres du rapport et de l’encart suivent le tableau des motifs', () => {
  const total = releveDuRapport(TOOLS_SURVEYED_AT).length;
  const n = motifsRevus(TOOLS_SURVEYED_AT).filter((m) => m.motif === 'réécrit').length;
  const plat = (t) => t.replace(/\s+/g, ' ');
  const rapport = plat(lireRapport(TOOLS_SURVEYED_AT));
  assert.ok(rapport.includes(`${n} motifs de verdict, relus dans la documentation de leur éditeur`), 'bilan');
  assert.ok(plat(section(TOOLS_SURVEYED_AT, 'Ce qui n’a pas été vérifié')).includes(
    `- Les motifs des ${total - n} autres verdicts n’ont pas été confrontés à la documentation de leur éditeur : ${n} l’ont été`), 'non vérifié');
  assert.ok(plat(section(TOOLS_SURVEYED_AT, 'Sources')).includes(
    '- Constat « inchangé » : rien vu dans cette passe qui touche le verdict ; l’outil n’a pas été relancé, et le motif de son verdict n’a pas été relu chez son éditeur.'), 'définition de « inchangé »');
  assert.ok(PAGES_REVUES.outils.nonVerifie.includes(
    `Le motif de ${total - n} verdicts sur ${total} n’a pas été relu dans la documentation de l’éditeur.`), 'encart');
});

test('L53 — textes relus du dernier rapport : la fiche et l’étude de chaque outil relu y sont, aucune empreinte dépassée', () => {
  const textes = textesRelus(TOOLS_SURVEYED_AT);
  const noms = textes.map((t) => t.texte);
  assert.equal(new Set(noms).size, noms.length, 'un texte deux fois');
  for (const m of motifsRevus(TOOLS_SURVEYED_AT)) {
    const t = testedTools.find((x) => x.id === m.outil);
    assert.ok(noms.includes(`fiche ${t.id}`), `fiche ${t.id} absente des textes relus`);
    // Champ fixe de la fiche : caseStudyHref désigne son étude.
    if (t.caseStudyHref) assert.ok(noms.includes(`étude ${t.caseStudyHref.split('/').filter(Boolean).pop()}`), `étude de ${t.id} absente`);
  }
  for (const t of textes) {
    assert.equal(t.empreinte, empreinte(texteRelu(t.texte)), `« ${t.texte} » a changé depuis la relecture du ${TOOLS_SURVEYED_AT} : `
      + 'relire son motif chez l’éditeur (sources du tableau « Motifs revérifiés »), puis reporter au rapport la ligne donnée par '
      + '`cd frontend && ../scripts/avec-node.sh node tests/lib/veille-outils.mjs`');
  }
});

test('L53 — rapport du 30-12-2026 : ce qui a été relu chez l’éditeur est figé (outils, motifs, sources, constats)', () => {
  const motifs = motifsRevus(JOUR);
  assert.deepEqual(motifs.map((m) => `${m.outil} : ${m.motif}`), ['vibe-kanban : hors motif', 'claude-context : réécrit',
    'superclaude-framework : réécrit', 'ccproxy : réécrit', 'code-review-graph : réécrit', 'claude-code-setup : hors motif']);
  const fige = section(JOUR, 'Motifs revérifiés chez l’éditeur') + motifs.map((m) => JSON.stringify(ligne(m.outil))).join('\n');
  assert.equal(empreinte(fige), EMPREINTE_DU_30_12, 'le relevé de la relecture du 30-12 a changé : source, constat ou suite');
});
const EMPREINTE_DU_30_12 = '9e232f0f394e'; // relevé du commit de la relecture

test('L53 — le tableau d’un rapport se lit strictement : formes voisines du vrai rapport refusées, jamais devinées', () => {
  const vrai = lireRapport(JOUR);
  const lire = (t) => tableauDe(t, 'Motifs revérifiés chez l’éditeur', COLONNES_MOTIFS);
  assert.equal(lire(vrai).length, 6);
  const debut = '| vibe-kanban | hors motif |';
  assert.ok(vrai.includes(debut));
  const fin = vrai.split('\n').find((l) => l.startsWith(debut));
  assert.throws(() => lire(vrai.replace(fin, `${fin} `)), /mal formée/, 'espace en fin de ligne');
  assert.throws(() => lire(vrai.replace(fin, `${fin.slice(0, -2)}|`)), /mal formée/, 'cellule collée à la barre finale');
  assert.throws(() => lire(vrai.replace(debut, '| vibe-kanban |  hors motif |')), /cellule/, 'cellule bordée d’espaces');
  assert.throws(() => lire(vrai.replace(fin, `| --- | --- | --- | --- | --- |\n${fin}`)), /second séparateur/, 'séparateur répété');
  assert.throws(() => lire(vrai.replace(fin, `${fin} | reste`)), /colonnes|mal formée/, 'colonne en trop');
  assert.equal(lire(vrai.replace(fin, `\`\`\`\n| a | b | c | d | e |\n\`\`\`\n${fin}`)).length, 6, 'bloc de code lu comme une ligne');
  assert.throws(() => lire(vrai.replace('## Motifs revérifiés chez l’éditeur\n', '## Motifs revérifiés\n')), /absente/);
});

test('Défaut 1 — encart de revue : la société de Vibe Kanban ferme, le projet continue', () => {
  assert.deepEqual(encore(PAGES_REVUES.outils.corrige.join('\n'), 'annoncé l’arrêt du projet', 'arrêt du projet'), []);
  assert.deepEqual(nonRelus('encart de revue'), []);
});

test('Cas 1 — fiche Vibe Kanban : société, service hébergé et projet distingués', () => {
  assert.deepEqual(encore(fiche('vibe-kanban'), 'annoncé l\'arrêt du projet', 'arrêt du projet'), []);
  assert.deepEqual(nonRelus('fiche vibe-kanban'), []);
});

test('Cas 2 — rapport, Vibe Kanban : même distinction, annonce citée', () => {
  assert.deepEqual(encore(ligne('vibe-kanban').constat, 'arrêt du projet'), []);
  assert.equal(motifsRevus(JOUR).find((m) => m.outil === 'vibe-kanban').source, '<https://www.vibekanban.com/blog/shutdown>');
});

test('Défaut 2 — claude-context : services hébergés non obligatoires, déploiement local documenté (rapport, fiche, index)', () => {
  const { constat, verdict } = ligne('claude-context');
  assert.deepEqual(encore(constat, 'dépendances payantes inchangées', 'services payants'), []);
  assert.equal(verdict, 'skip');
  assert.deepEqual(encore(fiche('claude-context'), 'Requiert deux deps externes payantes', 'dépendances externes inchangées', 'services payants'), []);
  assert.deepEqual(nonRelus('fiche claude-context'), []);
});

test('Cas 5 — étude token-optimizers et index des études : claude-context ne « requiert » plus Zilliz Cloud + OpenAI', () => {
  assert.deepEqual(encore(etude('token-optimizers-2026'), 'Requiert Zilliz Cloud + OpenAI', 'deux deps externes payantes', 'deps payantes externes', 'Skip (deps externes)'), []);
  assert.deepEqual(encore(readFileSync(new URL('../src/pages/case-studies.astro', import.meta.url), 'utf8'), 'deps externes'), []);
  assert.deepEqual(nonRelus('étude token-optimizers-2026'), []);
});

test('Cas 3 — SuperClaude : seul le guide du plugin est en japonais, l’installation est documentée en anglais', () => {
  assert.deepEqual(encore(etude('superclaude'), 'doc officielle d\'install est uniquement en japonais', 'doc canonique d\'install qui n\'existe qu\'en JP',
    'Chacun fait des choses différentes, aucun n\'est documenté de bout en bout.'), []);
  assert.deepEqual(encore(ligne('superclaude-framework').constat, 'doc d’install toujours en japonais'), []);
  assert.deepEqual(nonRelus('étude superclaude', 'fiche superclaude-framework'), []);
});

test('Cas 4 — ccproxy : sans autre clé, Claude reste servi par l’authentification en place', () => {
  assert.deepEqual(encore(etude('ccproxy'), 'ne fait rien d\'utile sans clés', 'Value requires API keys OpenAI/Gemini/Perplexity'), []);
  assert.deepEqual(nonRelus('étude ccproxy'), []);
});

test('Cas 6 — ccproxy : uv recommandé, pas requis (fiche, étude, rapport)', () => {
  assert.deepEqual(encore(fiche('ccproxy'), 'uv requis'), []);
  assert.deepEqual(encore(etude('ccproxy'), 'uv requis', 'curl-bootstrap requis', 'Bootstrap nécessaire avant même de tenter', 'toolchain Python manquante'), []);
  assert.deepEqual(nonRelus('fiche ccproxy', 'étude ccproxy'), []);
});

test('Cas 7 — code-review-graph : `install --dry-run` existe en v2.4.0.1 (fiche, étude token-optimizers, rapport)', () => {
  assert.deepEqual(encore(fiche('code-review-graph'), '(modifie config sans dry-run)'), []);
  assert.deepEqual(encore(etude('token-optimizers-2026'), 'sans dry-run)'), []);
  assert.notEqual(ligne('code-review-graph').constat, 'inchangé');
  assert.deepEqual(nonRelus('fiche code-review-graph', 'étude token-optimizers-2026'), []);
});

test('Cas 8 — étude code-review-graph : les manques sont datés du test, `code-review-graph uninstall` cité', () => {
  assert.deepEqual(encore(etude('code-review-graph'), 'Pas de <code class="font-mono text-caution text-[0.9em]">uninstall</code> standalone'), []);
  assert.deepEqual(nonRelus('étude code-review-graph'), []);
});

test('Cas 9 — claude-code-setup : version 1.0.1 au rapport, la fiche garde la version testée et dit la nouvelle', () => {
  assert.equal(ligne('claude-code-setup')['dernière version'], '1.0.1');
  assert.deepEqual(nonRelus('fiche claude-code-setup'), []);
});
