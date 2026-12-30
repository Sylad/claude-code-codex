// L126 — verdicts et relevés des cartes Tools tested (constats de la revue UX de L122, Nielsen 6 et 8).
// Le badge de verdict reprend le verdict ÉCRIT, jamais un verdict déduit. Une fiche liée à une étude de cas
// (caseStudyHref) porte le verdict de la DÉCISION de l'étude, qu'elle ait un verdict ou non (revue de L126 :
// SuperClaude « Reject + watchlist + skillify candidates extraits » badgé skillify, claude-token-efficient
// « Browsed, pas adopté en l'état » sans verdict). Sans étude : verdict écrit dans la fiche, ou aucun.
// Le badge se lit sans la couleur : libellé propre à chaque verdict, glyphe et bord en plus.
// Les étoiles et le dernier push relevés le jour du banc (après le relevé commun) sont ceux de la description,
// pour CHAQUE fiche qui les cite (aucune n'est ignorée faute de releveBanc).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';
import { VERDICT_BADGES } from '../src/data/tools-tested-types.ts';
import { formatEtoiles } from '../src/lib/format-etoiles.mjs';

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

const txt = (h) => h.split('<').map((m) => m.slice(m.indexOf('>') + 1)).join(' ').split(/\s/).filter(Boolean).join(' ');

/**
 * Décision de l'étude de cas pour l'outil `t` : le bloc « Décision » (son titre « Décision : … » s'il en porte une,
 * sinon le texte qui le suit), ou, dans une étude de plusieurs outils, le `verdictLabel` de l'outil.
 */
export function decisionDe(t, e) {
  for (const m of e.matchAll(/>\s*Décision/g)) {
    const reste = e.slice(m.index + 1);
    const fin = reste.indexOf('<');
    const [titre, ...suite] = reste.slice(0, fin).split(':');
    if (titre.trim() !== 'Décision' || !reste.startsWith('</', fin)) continue;
    return suite.length ? suite.join(':').trim() : txt(reste.slice(fin, fin + 800));
  }
  const ligne = e.match(new RegExp(`name: "${t.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[\\s\\S]{0,600}?verdictLabel: "([^"]+)"`));
  return ligne?.[1];
}

/** Verdict que dit une décision, lue au début : la première formule l'emporte (« Reject + watchlist + skillify … »). */
export function verdictDeDecision(d, e) {
  if (/^reject hard\b/i.test(d)) return 'reject-hard';
  if (/^reject \+ watchlist\b/i.test(d)) return 'reject-watchlist';
  if (/^(?:reject|rejet)\b/i.test(d)) return 'reject';
  if (/^skillify\b/i.test(d)) return 'skillify';
  if (/^adopt[- ]?condition/i.test(d)) return 'adopt-conditionnel';
  if (/^adopt/i.test(d)) return 'adopt';
  if (/^skip\b/i.test(d)) return 'skip';
  // Repéré sans passer au banc, pas adopté : écarté sans test.
  if (/^browsed\b.*pas adopt/i.test(d)) return 'skip';
  // « Pas d'adoption en l'état » : à revoir si l'étude a sa section Watchlist (ruflo), sinon rejet.
  if (/^pas d'adoption/i.test(d)) return />\s*Watchlist\s*</.test(e) ? 'reject-watchlist' : 'reject';
  return undefined;
}

test('L126 — la lecture des décisions rougit sur les deux écarts de la revue', () => {
  assert.equal(verdictDeDecision('Reject + watchlist + skillify candidates extraits. Le pire cas', ''), 'reject-watchlist');
  assert.equal(verdictDeDecision("Browsed, pas adopté en l'état. On ne copy-paste pas", ''), 'skip');
  assert.notEqual(verdictDeDecision('Reject + watchlist + skillify candidates extraits.', ''), 'skillify');
  assert.notEqual(verdictDeDecision("Browsed, pas adopté en l'état.", ''), undefined);
});

for (const t of testedTools) {
  test(`L126 — ${t.id} : badge = verdict écrit (décision de l'étude liée, sinon fiche)`, () => {
    if (t.caseStudyHref) {
      const e = etude(t.caseStudyHref.replace(/\/$/, ''));
      const d = decisionDe(t, e);
      assert.ok(d, `${t.caseStudyHref} : aucune décision lisible`);
      const v = verdictDeDecision(d, e);
      assert.ok(v, `${t.caseStudyHref} : décision « ${d.slice(0, 60)} » sans verdict reconnu`);
      assert.equal(t.verdict ?? 'sans verdict', v, `décision de l'étude : « ${d.slice(0, 60)} »`);
      return;
    }
    if (!t.verdict) {
      assert.doesNotMatch(t.description, /verdict|\badopt|\breject|skillify|\bskip\b/i, 'verdict écrit sans badge');
      return;
    }
    assert.match(t.description, ECRIT[t.verdict], `« ${t.verdict} » non écrit dans la fiche`);
  });
}

// Étoiles « 41,8 k » de la description → relevé dont l'affichage donne « 41,8 k » ; « dernier push le jour même »
// → jour du banc. Toute fiche qui cite un relevé du banc postérieur au relevé commun a son releveBanc ; dès que le
// relevé commun a rattrapé ce jour (L146, 30-12), la fiche porte stars/lastPush du relevé commun, sans releveBanc.
const JOUR_BANC = /\b(?:Testé|Examiné|relu le)\s(\d{4}-\d{2}-\d{2})\b/;
const citeUnReleve = (t) => /\sk\sétoiles/.test(t.description) && JOUR_BANC.test(t.description);
function controleReleve(t, commun) {
  const jour = t.description.match(JOUR_BANC)?.[1];
  if (!t.releveBanc) {
    assert.ok(jour <= commun, `relevé du ${jour} cité dans la fiche, absent de la carte`);
    assert.ok(t.stars > 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.lastPush ?? ''), 'relevé commun absent de la carte');
    return;
  }
  const { le, stars, lastPush, depot } = t.releveBanc;
  assert.ok(le > commun, 'un relevé antérieur au relevé commun irait dans stars/lastPush');
  assert.equal(t.stars, undefined, 'deux relevés sur une carte');
  assert.equal(t.lastPush, undefined, 'deux relevés sur une carte');
  assert.match(t.description, new RegExp(`${le}\\b`), 'jour du banc absent de la fiche');
  const i = t.description.search(/\sk\sétoiles/);
  assert.ok(i > 0, 'étoiles absentes de la fiche');
  const milliers = t.description.slice(0, i).split(/\s/).pop().replace(/[^\d,]/g, '');
  assert.equal(formatEtoiles(stars, 'fr'), `${milliers}\u00a0k`, 'étoiles de la carte ≠ étoiles de la fiche');
  const push = t.description.match(/dernier push le (jour même|\d{4}-\d{2}-\d{2})/)?.[1];
  assert.equal(lastPush, push === 'jour même' ? le : push, 'dernier push de la carte ≠ dernier push de la fiche');
  if (depot) assert.match(t.description, new RegExp(`dépôt ${depot}\\b`), 'dépôt du relevé non nommé dans la fiche');
}
for (const t of testedTools) {
  if (!citeUnReleve(t) && !t.releveBanc) continue;
  test(`L126 — ${t.id} : étoiles et dernier push de la carte = relevé le plus récent (banc ou commun)`, () => {
    controleReleve(t, TOOLS_SURVEYED_AT);
  });
}

test('L126 — les étoiles du jour du banc restent dans la fiche quand la veille passe la carte au relevé commun', () => {
  const lu = (id) => testedTools.find((t) => t.id === id).description.replace(/[\u00a0\u202f]/g, ' ');
  assert.match(lu('vercel-ui'), /Testé 2026-12-02 .*8,3 k étoiles/);
  assert.match(lu('ecc'), /309 k étoiles, MIT, dernier push le jour même/);
  assert.match(lu('claude-code-setup'), /dépôt claude-plugins-official : 49 k étoiles/);
});

// Le relevé commun a rattrapé tous les bancs le 30-12 : la garde se joue aussi sur les vraies fiches, avec leur relevé
// du banc tel que publié jusqu'au 30-12 (tools-tested-recents.ts, commit 15e412217) et le relevé commun d'alors.
const AU_BANC = {
  'vercel-ui': { le: '2026-12-02', stars: 8286, lastPush: '2026-12-01' },
  ecc: { le: '2026-11-23', stars: 309000, lastPush: '2026-11-23' },
  'claude-code-setup': { le: '2026-12-02', stars: 49000, lastPush: '2026-12-02', depot: 'claude-plugins-official' },
};
test('L126 — garde du relevé du banc : les fiches d’avant le 30-12 passent, chaque écart est refusé', () => {
  const avant = '2026-11-22';
  for (const [id, releveBanc] of Object.entries(AU_BANC)) {
    const t = { ...testedTools.find((x) => x.id === id), stars: undefined, lastPush: undefined, depot: undefined, releveBanc };
    controleReleve(t, avant);
    controleReleve(t, new Date(Date.parse(releveBanc.le) - 86_400_000).toISOString().slice(0, 10));
    assert.throws(() => controleReleve(t, releveBanc.le), /irait dans stars/, `${id} : relevé commun du jour du banc`);
    assert.throws(() => controleReleve({ ...t, releveBanc: undefined }, avant), /absent de la carte/);
    assert.throws(() => controleReleve({ ...t, releveBanc: undefined }, TOOLS_SURVEYED_AT), /relevé commun absent/);
    assert.throws(() => controleReleve({ ...t, stars: 1 }, avant), /deux relevés/);
    assert.throws(() => controleReleve({ ...t, lastPush: '2026-12-30' }, avant), /deux relevés/);
    assert.throws(() => controleReleve({ ...t, releveBanc: { ...releveBanc, stars: releveBanc.stars * 2 } }, avant), /étoiles de la carte/);
    assert.throws(() => controleReleve({ ...t, releveBanc: { ...releveBanc, lastPush: '2026-01-01' } }, avant), /dernier push de la carte/);
    assert.throws(() => controleReleve({ ...t, releveBanc: { ...releveBanc, depot: 'un-autre-depot' } }, avant), /dépôt du relevé/);
  }
});

test('L126 — le dépôt partagé de claude-code-setup est nommé, et seuls les outils qu’il contient le nomment', () => {
  assert.equal(testedTools.find((t) => t.id === 'claude-code-setup').depot, 'claude-plugins-official');
  for (const t of testedTools.filter((x) => x.depot)) {
    assert.ok(new URL(t.url).pathname.split('/')[2] === t.depot, `${t.id} : ${t.url} n’est pas dans le dépôt ${t.depot}`);
  }
});

test('L126 — étoiles au format de la langue de la page', () => {
  assert.equal(formatEtoiles(41800, 'fr'), '41,8 k');
  assert.equal(formatEtoiles(41800, 'en'), '41.8k');
  assert.equal(formatEtoiles(49000, 'fr'), '49 k');
  assert.equal(formatEtoiles(8286, 'fr'), '8,3 k');
  assert.equal(formatEtoiles(362, 'fr'), '362');
  assert.equal(formatEtoiles(undefined), '');
});
