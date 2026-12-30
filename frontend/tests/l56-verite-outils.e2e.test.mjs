// L56 — corrections de vérité sur les outils testés (docs/verite-site.md, « Corrections à faire, par page »).
// Valeurs relevées via l'API GitHub / npm le 2026-10-31, puis à chaque veille (L53 : docs/veille-outils/<jour>.md). Lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { releveDuRapport } from './lib/veille-outils.mjs';

const page = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8');
const texte = (p) => page(p).replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');

test('R1 — archify : licence Apache-2.0 (et non MIT)', () => {
  assert.equal(testedTools.find((t) => t.id === 'archify').license, 'Apache-2.0');
});

test('R2 — étoiles et dernier push de chaque outil = rapport du dernier relevé', () => {
  const releve = new Map(releveDuRapport(TOOLS_SURVEYED_AT).map((l) => [l.outil, [l.étoiles, l['dernier push']]]));
  for (const t of testedTools.filter((x) => !x.releveBanc)) {
    assert.ok(releve.has(t.id), `relevé manquant pour ${t.id}`);
    assert.deepEqual([t.stars, t.lastPush], releve.get(t.id), t.id);
  }
});

test('R3 — TanStack Start : version 1.170.3 (et plus 1.169.4)', () => {
  const d = testedTools.find((t) => t.id === 'tanstack-start').description;
  assert.match(d, /v1\.170\.3 au 2026-12-30/);
  assert.doesNotMatch(d, /1\.169/);
});

test('R4 — /case-studies affiche la date du relevé des étoiles et licences', () => {
  assert.equal(TOOLS_SURVEYED_AT, '2026-12-30');
  assert.match(texte('case-studies'), /Étoiles, licences et dates de push relevées le 30 décembre 2026/);
});

test('R5 — /case-studies : étoile affichée = valeur du relevé (ccproxy 359, pas 400 ni 362)', () => {
  const t = texte('case-studies');
  assert.match(t, /★ 91,8\sk/); // rtk 91 787 au relevé du 30-12
  assert.match(t, /★ 359(?!\d)/);
  assert.doesNotMatch(t, /★ 362(?!\d)/);
  assert.doesNotMatch(t, /★ 400(?!\d)/);
});

// L133 (4e passe) : les études écrivent leurs étoiles à la française (« 106 k étoiles ») ; les anciennes valeurs
// restent refusées sous les deux écritures. `texte` remplace l'insécable par une espace.
const PAGES = {
  'case-studies/claude-code-templates': { oui: [/v1\.35\.2/, /35,3 k étoiles/], non: [/v1\.28\.16 stable,/, /\b33 ?k(★| étoiles)/] },
  'case-studies/claude-mem': { oui: [/v18\.2\.0/, /124,6 k étoiles/], non: [/v13\.0\.1 stable,/, /106 ?k(★| étoiles)/, /106 000/] },
  'case-studies/code-review-graph': { oui: [/33,3 k étoiles/], non: [/32[.,]5 ?k/] },
  'case-studies/drona23-token-efficient': { oui: [/6,4 k étoiles/], non: [/6[.,]1 ?k/, /dormant/] },
  'case-studies/superclaude': { oui: [/24 k étoiles/, /v5\.0/], non: [/23[.,]9 ?k(★| étoiles)/] },
  'case-studies/token-optimizers-2026': { oui: [/20,1 k étoiles/, /v20/], non: [/19[.,]3 ?k(⭐| étoiles)/] },
  'case-studies/token-savior': { oui: [/v4\.24\.0/, /1,3 k étoiles/], non: [/1[.,]2 ?k(★| étoiles)/] },
  'case-studies/alexgreensh-polyform': { oui: [/3,4 k étoiles/], non: [/~1 ?k(★| étoiles)/] },
  'case-studies/ccproxy': { oui: [/359 étoiles/, /dernier push le 10 août 2026/], non: [/400 ?(★|étoiles)/, /push aujourd/] },
  'case-studies/hermes-agent': { oui: [/277 838 au 30 décembre/], non: [/259 005/] },
};
for (const [p, { oui, non }] of Object.entries(PAGES)) {
  test(`R6 — /${p} : valeurs du relevé présentes, anciennes absentes`, () => {
    const t = texte(p);
    for (const re of oui) assert.match(t, re, p);
    for (const re of non) assert.doesNotMatch(t, re, p);
  });
}
