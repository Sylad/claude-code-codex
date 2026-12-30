// L53 — veille mensuelle des outils : chaque relevé commun a son rapport daté, et les fiches disent la même chose.
// Données : docs/veille-outils/2026-12-30.md (API GitHub, 30-12-2026) et les vraies fiches et études du site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { VERDICT_BADGES, releveDe } from '../src/data/tools-tested-types.ts';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';
import { releveDuRapport } from './lib/veille-outils.mjs';

// Un outil testé après le relevé commun porte releveBanc : il entre au rapport à la veille suivante.
const releves = testedTools.filter((t) => !t.releveBanc);

test('L53 — le rapport du relevé commun couvre chaque outil : étoiles, push, licence, verdict reconnu', () => {
  const lignes = releveDuRapport(TOOLS_SURVEYED_AT);
  assert.deepEqual(lignes.map((l) => l.outil).sort(), releves.map((t) => t.id).sort());
  const badges = new Set(Object.values(VERDICT_BADGES).map((b) => b.label));
  for (const l of lignes) {
    const t = testedTools.find((x) => x.id === l.outil);
    assert.deepEqual([t.stars, t.lastPush, t.license ?? '—'], [l.étoiles, l['dernier push'], l.licence], l.outil);
    assert.ok(badges.has(l.verdict), `${l.outil} : verdict « ${l.verdict} »`);
    assert.ok(l.constat.length > 3, `${l.outil} : sans constat`);
  }
});

test('L53 — l’encart de revue de la page porte la date du relevé commun ou une date plus récente', () => {
  assert.ok(PAGES_REVUES.outils.derniereRevue >= TOOLS_SURVEYED_AT);
});

// Adresses relevées mortes (404) ou déplacées le 30-12-2026.
const PERDUES = ['github.com/Mibayy/tsbench', 'polyformproject.org/licenses/noncommercial/1.0.0/', 'github.com/starbased-co/',
  'github.com/ryoppippi/ccusage', '//claude-mem.ai', 'hermes-agent.nousresearch.com'];

test('L53 — aucune fiche ni étude ne renvoie vers une adresse morte ou déplacée', () => {
  const src = new URL('../src/', import.meta.url);
  const fichiers = ['data/tools-tested.ts', 'data/tools-tested-recents.ts',
    ...readdirSync(new URL('pages/case-studies/', src)).map((f) => `pages/case-studies/${f}`)].filter((f) => /\.(ts|astro)$/.test(f));
  assert.ok(fichiers.length > 10, 'aucune étude lue');
  const fautes = fichiers.flatMap((f) => {
    const s = readFileSync(new URL(f, src), 'utf8');
    return PERDUES.filter((u) => s.includes(u)).map((u) => `${f} : ${u}`);
  });
  assert.deepEqual(fautes, []);
});

test('L53 — claude-code-setup garde le nom du dépôt dont viennent ses étoiles', () => {
  const t = testedTools.find((x) => x.id === 'claude-code-setup');
  assert.equal(releveDe(t, TOOLS_SURVEYED_AT).depot, 'claude-plugins-official');
});

test('L53 — un outil testé après le relevé commun affiche son relevé du banc, daté', () => {
  // Vraie fiche vercel-ui telle que publiée du 02-12 au 30-12-2026 (tools-tested-recents.ts, commit c46d69f36).
  const t = { ...testedTools.find((x) => x.id === 'vercel-ui'), stars: undefined, lastPush: undefined,
    releveBanc: { le: '2026-12-02', stars: 8286, lastPush: '2026-12-01' } };
  assert.deepEqual(releveDe(t, '2026-11-22'), { le: '2026-12-02', stars: 8286, lastPush: '2026-12-01', propre: true });
});
