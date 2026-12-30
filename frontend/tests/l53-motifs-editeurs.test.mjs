// L53 (2e passe, revue Codex) — le motif d'un verdict se relit chez l'éditeur, pas dans la fiche précédente.
// Données : le rapport docs/veille-outils/2026-12-30.md (section « Motifs revérifiés chez l’éditeur », sources lues
// le 30-12-2026 : annonce de bloop, FAQ de claude-context, pages PyPI de superclaude 4.3.1 et claude-ccproxy 1.2.0,
// README et docs/USAGE.md de code-review-graph v2.4.0.1, manifeste du plugin claude-code-setup) et les vraies
// fiches, études et encart de revue du site. Chaque cas : l'ancienne affirmation refusée, le fait de la source exigé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';
import { lireRapport, motifsRevus, releveDuRapport } from './lib/veille-outils.mjs';

const fiche = (id) => testedTools.find((t) => t.id === id).description;
const etude = (nom) => readFileSync(new URL(`../src/pages/case-studies/${nom}.astro`, import.meta.url), 'utf8');
const ligne = (id) => releveDuRapport(TOOLS_SURVEYED_AT).find((l) => l.outil === id);
const a = (texte, ...faits) => { for (const f of faits) assert.ok(texte.includes(f), `absent : « ${f} »`); };
const sans = (texte, ...faux) => { for (const f of faux) assert.ok(!texte.includes(f), `encore là : « ${f} »`); };

const REVUS = ['ccproxy', 'claude-code-setup', 'claude-context', 'code-review-graph', 'superclaude-framework', 'vibe-kanban'];

test('L53 — motifs revérifiés : liste fermée, chaque ligne a sa source chez l’éditeur et un constat au relevé', () => {
  const motifs = motifsRevus(TOOLS_SURVEYED_AT);
  assert.deepEqual(motifs.map((m) => m.outil).sort(), REVUS);
  for (const m of motifs) {
    const l = ligne(m.outil);
    assert.ok(l, `${m.outil} : hors du relevé`);
    assert.notEqual(l.constat, 'inchangé', `${m.outil} : motif revu mais constat « inchangé »`);
    const sources = m.source.split(' ; ');
    for (const s of sources) {
      const u = new URL(s.slice(1, -1)); // écrit <https://…>
      assert.ok(s.startsWith('<https://') && s.endsWith('>'), s);
      assert.ok(['github.com', 'pypi.org', 'www.vibekanban.com'].includes(u.hostname), `${m.outil} : source ${u.hostname}`);
      // Une source GitHub est le dépôt relevé pour cet outil, pas un tiers.
      if (u.hostname === 'github.com') assert.equal(u.pathname.split('/').slice(1, 3).join('/'), l['dépôt'], m.outil);
    }
    assert.ok(m['ce que dit la source'].length > 20 && m.suite.length > 10, m.outil);
  }
});

test('L53 — le rapport dit que les autres motifs n’ont pas été confrontés aux éditeurs, avec leur nombre', () => {
  const reste = releveDuRapport(TOOLS_SURVEYED_AT).length - REVUS.length;
  const s = lireRapport(TOOLS_SURVEYED_AT).split('\n## ').find((x) => x.startsWith('Ce qui n’a pas été vérifié\n')).replace(/\s+/g, ' ');
  a(s, `Les motifs des ${reste} autres verdicts n’ont pas été confrontés à la documentation de leur éditeur`);
});

test('Défaut 1 — encart de revue : la société de Vibe Kanban ferme, le projet continue', () => {
  const c = PAGES_REVUES.outils.corrige.join('\n');
  sans(c, 'annoncé l’arrêt du projet', 'arrêt du projet');
  a(c, 'Vibe Kanban : la société éditrice, bloop, a annoncé sa fermeture ; le projet continue en open source, maintenu par la communauté.');
});

test('Cas 1 — fiche Vibe Kanban : société, service hébergé et projet distingués', () => {
  const d = fiche('vibe-kanban');
  sans(d, 'annoncé l\'arrêt du projet', 'arrêt du projet');
  a(d, 'la société éditrice, a annoncé sa fermeture', 'le projet continue en open source, maintenu par la communauté',
    'services distants retirés', 'espaces de travail locaux conservés');
});

test('Cas 2 — rapport, Vibe Kanban : même distinction, annonce citée', () => {
  const { constat } = ligne('vibe-kanban');
  sans(constat, 'arrêt du projet');
  a(constat, 'société éditrice', 'le projet continue en open source', 'services distants retirés', '<https://www.vibekanban.com/blog/shutdown>');
});

test('Défaut 2 — claude-context : services payants non obligatoires, déploiement local documenté (rapport et fiche)', () => {
  const { constat, verdict } = ligne('claude-context');
  sans(constat, 'dépendances payantes inchangées');
  a(constat, 'services payants non obligatoires', 'Milvus + Ollama', 'non essayé');
  assert.equal(verdict, 'skip');
  const d = fiche('claude-context');
  sans(d, 'Requiert deux deps externes payantes', 'dépendances externes inchangées');
  a(d, 'déploiement entièrement local', 'Milvus', 'Ollama', 'non essayé');
});

test('Cas 5 — étude token-optimizers : claude-context ne « requiert » plus Zilliz Cloud + OpenAI', () => {
  const s = etude('token-optimizers-2026');
  sans(s, 'Requiert Zilliz Cloud + OpenAI', 'deux deps externes payantes', 'deps payantes externes');
  a(s, 'déploiement local documenté par la FAQ (Milvus par Docker + Ollama), non essayé');
});

test('Cas 3 — SuperClaude : seul le guide du plugin est en japonais, l’installation est documentée en anglais', () => {
  const s = etude('superclaude');
  sans(s, 'doc officielle d\'install est uniquement en japonais', 'doc canonique d\'install qui n\'existe qu\'en JP');
  a(s, '`pipx install superclaude`', 'documentée en anglais sur PyPI', 'https://pypi.org/project/superclaude/');
  const { constat } = ligne('superclaude-framework');
  sans(constat, 'doc d’install toujours en japonais');
  a(constat, '`PLUGIN_INSTALL.md`', 'en anglais sur PyPI');
});

test('Cas 4 — ccproxy : sans autre clé, Claude reste servi par l’authentification en place', () => {
  const s = etude('ccproxy');
  sans(s, 'ne fait rien d\'utile sans clés', 'Value requires API keys OpenAI/Gemini/Perplexity');
  a(s, 'l\'authentification Claude déjà en place', 'https://pypi.org/project/claude-ccproxy/');
});

test('Cas 6 — ccproxy : uv recommandé, pas requis (fiche, étude, rapport)', () => {
  sans(fiche('ccproxy'), 'uv requis');
  a(fiche('ccproxy'), '`uv` recommandé, `pip` possible');
  sans(etude('ccproxy'), 'uv requis', 'curl-bootstrap requis');
  a(etude('ccproxy'), 'pip</code> possible');
  a(ligne('ccproxy').constat, '`pip` possible', 'ni `uninstall` ni `--dry-run`');
});

test('Cas 7 — code-review-graph : `install --dry-run` existe en v2.4.0.1 (fiche, étude token-optimizers, rapport)', () => {
  const d = fiche('code-review-graph');
  sans(d, '(modifie config sans dry-run)');
  a(d, 'au test (v2.3.3)', 'la v2.4.0.1 documente `install --dry-run` et `uninstall`, non essayés');
  sans(etude('token-optimizers-2026'), 'sans dry-run)');
  a(etude('token-optimizers-2026'), '`install --dry-run` documenté depuis, non essayé');
  assert.notEqual(ligne('code-review-graph').constat, 'inchangé');
  a(ligne('code-review-graph').constat, '`install --dry-run`', '`uninstall`', 'non essayés');
});

test('Cas 8 — étude code-review-graph : les manques sont datés du test, `code-review-graph uninstall` cité', () => {
  const s = etude('code-review-graph');
  a(s, '>code-review-graph uninstall</code>', '>install --dry-run</code>', 'v2.4.0.1', 'non essayés');
  sans(s, 'Pas de <code class="font-mono text-caution text-[0.9em]">uninstall</code> standalone');
});

test('Cas 9 — claude-code-setup : version 1.0.1 au rapport, la fiche garde la version testée et dit la nouvelle', () => {
  const l = ligne('claude-code-setup');
  assert.equal(l['dernière version'], '1.0.1');
  const d = fiche('claude-code-setup');
  a(d, 'v1.0.0 au test', 'v1.0.1');
});
