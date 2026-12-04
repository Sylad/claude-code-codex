// L126 — verdicts et relevés des cartes Tools tested (constats de la revue UX de L122, Nielsen 6 et 8).
// Le badge de verdict reprend le verdict ÉCRIT dans la fiche (ou dans son étude de cas), jamais un verdict
// déduit : une fiche qui écrit un verdict a son badge, une fiche sans verdict écrit n'en porte pas.
// Le badge se lit sans la couleur : libellé propre à chaque verdict, glyphe et bord en plus.
// Les étoiles et le dernier push relevés le jour du banc (après le relevé commun) sont ceux de la description.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { VERDICT_BADGES } from '../src/data/tools-tested-types.ts';

const ECRIT = {
  adopt: /\badopt[ée]?\b(?![- ]?condition)/i,
  'adopt-conditionnel': /\badopt[- ]condition/i,
  skillify: /\bskillify\b/i,
  'reject-watchlist': /\breject \+ watchlist\b/i,
  reject: /\b(?:reject(?! \+ watchlist| hard)|rejet)\b/i,
  'reject-hard': /\breject hard\b/i,
  skip: /\bskip\b/i,
};
const etude = (href) => readFileSync(fileURLToPath(new URL(`../src/pages${href}.astro`, import.meta.url)), 'utf8');

test('L126 — chaque verdict a un badge lisible sans la couleur : libellé, glyphe et bord qui lui sont propres', () => {
  const cles = [...Object.keys(ECRIT), 'aucun'];
  assert.deepEqual(Object.keys(VERDICT_BADGES).sort(), cles.sort());
  const libelles = new Set();
  const formes = new Set();
  for (const [v, b] of Object.entries(VERDICT_BADGES)) {
    assert.ok(b.label.length >= 4, `${v} : libellé vide`);
    assert.ok(b.glyphe.trim().length === 1, `${v} : glyphe`);
    assert.match(b.classes, /\btext-(?:positive|negative|caution|claude-soft|ink-muted)\b/, `${v} : texte en jeton opaque`);
    assert.doesNotMatch(b.classes, /\/\d/, `${v} : couleur à transparence`);
    libelles.add(b.label);
    formes.add(`${b.glyphe} ${b.classes.match(/border-(?:solid|dashed|dotted|double)/)?.[0]}`);
  }
  assert.equal(libelles.size, cles.length, 'deux verdicts ont le même libellé');
  assert.equal(formes.size, cles.length, 'deux verdicts ont la même forme (glyphe et bord)');
});

for (const t of testedTools) {
  test(`L126 — ${t.id} : badge = verdict écrit dans la fiche`, () => {
    if (!t.verdict) {
      assert.doesNotMatch(t.description, /verdict|\badopt|\breject|skillify|\bskip\b/i, 'verdict écrit sans badge');
      return;
    }
    if (ECRIT[t.verdict].test(t.description)) return;
    // Sinon, l'étude de cas le dit : verdict écrit, ou « non-adopté » dans la fiche et section Watchlist dans l'étude (ruflo).
    const e = t.caseStudyHref ? etude(t.caseStudyHref) : '';
    const watchlist = t.verdict === 'reject-watchlist' && /non-adopt/i.test(t.description) && />\s*Watchlist\s*</.test(e);
    assert.ok(ECRIT[t.verdict].test(e) || watchlist, `« ${t.verdict} » écrit ni dans la fiche ni dans son étude`);
  });
}

// Étoiles « 41,8 k » de la description → 41 800 ; « dernier push le jour même » → jour du banc.
for (const t of testedTools.filter((x) => x.releveBanc)) {
  test(`L126 — ${t.id} : étoiles et dernier push du jour du banc, tels que la fiche les cite`, () => {
    const { le, stars, lastPush } = t.releveBanc;
    assert.ok(le > TOOLS_SURVEYED_AT, 'un relevé antérieur au relevé commun irait dans stars/lastPush');
    assert.equal(t.stars, undefined, 'deux relevés sur une carte');
    assert.match(t.description, new RegExp(`${le}\\b`), 'jour du banc absent de la fiche');
    const i = t.description.search(/\sk\sétoiles/);
    assert.ok(i > 0, 'étoiles absentes de la fiche');
    const milliers = t.description.slice(0, i).split(/\s/).pop().replace(/[^\d,]/g, '');
    assert.equal(stars, Math.round(Number(milliers.replace(',', '.')) * 1000));
    const push = t.description.match(/dernier push le (jour même|\d{4}-\d{2}-\d{2})/)?.[1];
    assert.equal(lastPush, push === 'jour même' ? le : push);
  });
}
