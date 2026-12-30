// L101 — unslop (heydamir/unslop) ajouté au catalogue Tools tested d'après la note de test du 25-11 : statut testé,
// verdict skillify, ce qui marche, ce qui contredit nos règles, les 4 signes jugés intéressants (reprise proposée puis
// écartée le 29-11, revue r1). Pas d'étude de cas (rien installé). Étoiles du jour du test dans la
// description ; sur la carte, celles du relevé commun dès qu'il suit le test (L146, 30-12). Rien de privé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';

const URL = 'https://github.com/heydamir/unslop';
const fiche = () => testedTools.find((x) => x.id === 'unslop');

test('L101 — unslop : source, statut testé, licence, pas d’étude de cas ni de badge antérieur au test', () => {
  const t = fiche();
  assert.ok(t, 'fiche unslop absente');
  assert.equal(t.status, 'tested');
  assert.equal(t.author, 'heydamir');
  assert.equal(t.category, 'skill');
  assert.equal(t.url, URL);
  assert.equal(t.license, 'CC-BY-4.0');
  assert.equal(t.caseStudyHref, undefined, 'pas d’étude de cas');
  assert.ok(TOOLS_SURVEYED_AT >= '2026-11-25', 'le badge ★ daterait d’avant le test');
  assert.ok(t.stars > 0, 'étoiles du relevé commun absentes');
  assert.ok(t.lastPush <= TOOLS_SURVEYED_AT, 'dernier push du relevé commun absent ou postérieur au relevé');
  assert.equal(t.releveBanc, undefined, 'relevé du banc dépassé par le relevé commun');
  assert.ok(t.tags.includes('skillify') && t.tags.includes('tested'));
  assert.equal(testedTools.filter((x) => x.id === 'unslop' || x.url === URL).length, 1, 'une seule fiche');
});

test('L101 — unslop : date du test, relevé du dépôt et verdict', () => {
  const d = fiche().description;
  assert.match(d, /Testé 2026-11-25/);
  assert.match(d, /21,6\u00a0k étoiles/);
  assert.match(d, /CC BY 4\.0/);
  assert.match(d, /créé le 2026-10-29/);
  assert.match(d, /dernier push le 2026-11-15/);
  assert.match(d, /Verdict\u00a0: skillify/);
});

test('L101 — unslop : ce qui marche (liste de signes mesurée sur nos fronts, faux positifs)', () => {
  const d = fiche().description;
  for (const re of [/aucun hook/, /aucun MCP/, /configuration de Claude Code inchangée/, /sans rien installer/,
    /75 espacements arbitraires en px/, /16 `transition-all`/, /26 et 10/, /faux positifs/, /animate-pulse/]) {
    assert.match(d, re, String(re));
  }
});

test('L101 — unslop : ce qui contredit nos règles (mode refonte = goût)', () => {
  const d = fiche().description;
  assert.match(d, /mode refonte/);
  assert.match(d, /goût/);
  assert.match(d, /jamais un style de catalogue sur une app à charte/);
  assert.match(d, /règle ou (une )?mesure/);
});

test('L101 — unslop : la décision en tête de fiche, en une phrase', () => {
  const d = fiche().description;
  assert.match(d, /^Verdict\u00a0: skillify\b[^.]*\./, 'la fiche commence par le verdict');
  assert.equal(d.match(/Verdict\u00a0:/g).length, 1, 'un seul verdict, en tête');
});

// Revue r1 : la note du 25-11 PROPOSAIT de reprendre 4 signes dans la revue UX de cadence ; la reprise a été
// écartée le 29-11 (ajout sans gain mesuré). La fiche dit les 4 signes jugés intéressants, la proposition, son
// abandon et la condition de réouverture ; jamais qu'ils sont repris ni qu'une mesure court.
test('L101 — unslop : 4 signes jugés intéressants, reprise proposée puis écartée faute de gain mesuré', () => {
  const d = fiche().description;
  assert.match(d, /4 signes mesurables/);
  for (const re of [/formats de nombres mêlés/, /variation sans référence/, /emoji porteur de statut/,
    /animation en boucle sur un élément qui n'est pas en direct/]) {
    assert.match(d, re, String(re));
  }
  assert.match(d, /jugés intéressants/);
  assert.match(d, /reprise[^.]*proposée[^.]*puis écartée faute de gain mesuré/);
  assert.match(d, /rouverte si/);
  assert.doesNotMatch(d, /signes (mesurables )?repris|repris dans les tics|sont repris/, 'reprise présentée comme faite');
  assert.doesNotMatch(d, /10 revues UX|Mesure de l'apport|revues UX suivantes/, 'mesure présentée comme en cours');
  assert.match(d, /À revoir si/);
});

const PRIVE = [
  /big-blue|mini-blue|dark-blue|mobi-blue|blue-fleet/i,
  /\bL\d{2,}\b/,
  /\bD-\d+/,
  /compte pro/i,
  /\/home\/|~\/|\btmp\//,
  /sylvain/i,
  /sladoire/i,
  /originSessionId|[0-9a-f]{8}-[0-9a-f]{4}-/,
];

test('L101 — unslop : rien de privé dans la fiche', () => {
  const t = fiche();
  const tout = [t.name, t.author, t.description, ...t.tags].join(' ');
  for (const re of PRIVE) assert.doesNotMatch(tout, re, String(re));
});

test('L101 — unslop : ni guillemet ni unité « k » séparables de leur mot à la ligne', () => {
  const d = fiche().description;
  assert.ok(d.includes('«'), 'la fiche cite entre guillemets');
  assert.doesNotMatch(d, /« | »/, 'espace ordinaire collée à un guillemet');
  assert.doesNotMatch(d, /\d k\b/, 'espace ordinaire entre un nombre et « k »');
  assert.match(d, /« direction »/);
});
