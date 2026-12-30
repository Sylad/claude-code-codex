// L53 — veille mensuelle des outils : chaque relevé commun a son rapport daté, et les fiches disent la même chose.
// Données : docs/veille-outils/2026-12-30.md (API GitHub, 30-12-2026) et les vraies fiches et études du site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { VERDICT_BADGES, releveDe } from '../src/data/tools-tested-types.ts';
import { PAGES_REVUES } from '../src/lib/revue-contenu.mjs';
import { adressesPerdues, releveDuRapport } from './lib/veille-outils.mjs';

// Un outil testé après le relevé commun porte releveBanc : il entre au rapport à la veille suivante.
const releves = testedTools.filter((t) => !t.releveBanc);

test('L53 — le rapport du relevé commun couvre chaque outil : étoiles, push, licence, même verdict', () => {
  const lignes = releveDuRapport(TOOLS_SURVEYED_AT);
  assert.deepEqual(lignes.map((l) => l.outil).sort(), releves.map((t) => t.id).sort());
  for (const l of lignes) {
    const t = testedTools.find((x) => x.id === l.outil);
    assert.deepEqual([t.stars, t.lastPush, t.license ?? '—'], [l.étoiles, l['dernier push'], l.licence], l.outil);
    assert.equal(l.verdict, t.verdict ? VERDICT_BADGES[t.verdict].label : 'sans verdict', `${l.outil} : verdict`);
    // Même propriétaire que le dépôt relevé (dépôt déplacé : l'auteur affiché suit).
    if (t.url.startsWith('https://github.com/')) assert.equal(t.url.split('/')[3].toLowerCase(), l['dépôt'].split('/')[0].toLowerCase(), `${l.outil} : propriétaire`);
    assert.ok(l.constat.length > 3, `${l.outil} : sans constat`);
  }
});

test('L53 — l’encart de revue de la page porte la date du relevé commun ou une date plus récente', () => {
  assert.ok(PAGES_REVUES.outils.derniereRevue >= TOOLS_SURVEYED_AT);
});

test('L53 — aucune page, fiche ni étude ne renvoie vers une adresse morte ou déplacée', () => {
  const src = new URL('../src/', import.meta.url);
  const fichiers = readdirSync(src, { recursive: true }).filter((f) => /\.(ts|mjs|astro|vue|mdx?)$/.test(f));
  assert.ok(fichiers.some((f) => f.endsWith('claude-mem.astro')) && fichiers.length > 50, 'sources non lues');
  const fautes = fichiers.flatMap((f) => adressesPerdues(readFileSync(new URL(f, src), 'utf8')).map((u) => `${f} : ${u}`));
  assert.deepEqual(fautes, []);
});

test('L53 — une adresse perdue est reconnue sous ses formes voisines, pas ses voisines vivantes', () => {
  for (const s of ['https://github.com/mibayy/tsbench', '`https://github.com/starbased-co`', 'https://www.claude-mem.ai',
    'https://claude-mem.ai/docs', '[ccusage](https://www.github.com/ryoppippi/ccusage#readme)', 'github.com/Mibayy/tsbench',
    'https://polyformproject.org/licenses/noncommercial/1.0.0/']) assert.equal(adressesPerdues(s).length, 1, s);
  // Adresses vivantes relevées le même jour.
  for (const s of ['https://polyformproject.org/licenses/noncommercial/1.0.0', 'https://cmem.ai', 'https://github.com/ccusage/ccusage',
    'https://github.com/thedotmack/claude-mem', 'https://github.com/Mibayy/token-savior']) assert.deepEqual(adressesPerdues(s), [], s);
});

test('L53 — Convex : auteur du dépôt déplacé (get-convex → convex, rapport du 30-12)', () => {
  const l = releveDuRapport(TOOLS_SURVEYED_AT).find((x) => x.outil === 'convex');
  assert.equal(testedTools.find((x) => x.id === 'convex').author, l['dépôt'].split('/')[0]);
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

test('L53 — token-savior : tsbench, introuvable au 30-12, n’est plus présenté comme disponible', () => {
  const s = readFileSync(new URL('../src/pages/case-studies/token-savior.astro', import.meta.url), 'utf8')
    .replaceAll('<em>', '').replaceAll('</em>', '').split(/\s/).filter(Boolean).join(' ');
  assert.ok(!s.includes('expose tsbench'));
  assert.ok(s.includes('exposait au test tsbench'));
});
