// L122 — quatre bancs du 02-12 ajoutés au catalogue Tools tested : EGM (skillify), Ponytail (skillify),
// claude-code-setup (reject, 2 idées retenues), harness (reject hard, précisions de Sylvain du 02-12). Dépôt, licence et étoiles relevés sur l'API GitHub le 02-12 ;
// mesures et verdicts d'après la demande du lead. Rien de privé, pas d'étude de cas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';

const ATTENDU = {
  'elephant-goldfish-model': {
    author: 'google',
    category: 'plugin',
    url: 'https://github.com/google/elephant-goldfish-model',
    license: 'Apache-2.0',
    verdict: /Verdict : skillify/,
    mesures: [/24,5 k étoiles/, /4 décisions laissées à celui qui code/, /21 s/, /0,51 \$/, /sans contexte/],
  },
  ponytail: {
    author: 'DietrichGebert',
    category: 'skill',
    url: 'https://github.com/DietrichGebert/ponytail',
    license: 'MIT',
    verdict: /Verdict : skillify/,
    mesures: [/203 k étoiles/, /2026-11-22/, /−29 % de code/, /4 tests au lieu de 8/, /Plugin évité/, /hooks/, /ligne d'état/],
  },
  'claude-code-setup': {
    author: 'anthropics',
    category: 'plugin',
    url: 'https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-code-setup',
    license: 'Apache-2.0',
    verdict: /Verdict : reject/,
    mesures: [/officiel/, /claude-automation-recommender/, /rien à installer/, /déjà couvertes/, /2 idées retenues/,
      /bibliothèque standard/, /dossier de données réelles/, /0,18 \$/, /2 de nos dépôts/],
  },
  'revfactory-harness': {
    author: 'revfactory',
    category: 'plugin',
    url: 'https://github.com/revfactory/harness',
    license: 'Apache-2.0',
    verdict: /Verdict : reject hard, rien à reprendre/,
    mesures: [/v2\.1\.0/, /9,4 k étoiles/, /2026-09-28/, /--plugin-dir/, /rien d'installé/, /coréen seulement/,
      /~100 s/, /trois agents/, /hook de commit/, /\+60 %[^.]*l'auteur, sur 15 tâches, non vérifiés/, /À revoir/],
  },
};

const PRIVE = [
  /big-blue|mini-blue|dark-blue|mobi-blue/i,
  /fonds-ecran/i,
  /\bL\d{2,}\b/,
  /\bD-\d+/,
  /compte pro/i,
  /\/home\/|~\/|\btmp\//,
  /sylvain/i,
  /sladoire/i,
  /test-tool/,
];

for (const [id, a] of Object.entries(ATTENDU)) {
  test(`L122 — ${id} : source, statut, verdict et mesures du banc du 02-12`, () => {
    const t = testedTools.find((x) => x.id === id);
    assert.ok(t, `fiche ${id} absente`);
    assert.equal(t.status, 'tested');
    assert.equal(t.author, a.author);
    assert.equal(t.category, a.category);
    assert.equal(t.url, a.url);
    assert.equal(t.license, a.license);
    assert.equal(t.caseStudyHref, undefined, 'pas d’étude de cas');
    // L146 : le relevé commun du 30-12 suit le banc, la carte porte ses étoiles ; celles du banc restent dans la description.
    assert.ok(TOOLS_SURVEYED_AT >= '2026-12-02', 'le badge ★ daterait d’avant le test');
    assert.ok(t.stars > 0, 'étoiles du relevé commun absentes');
    assert.ok(t.lastPush <= TOOLS_SURVEYED_AT, 'dernier push du relevé commun absent ou postérieur au relevé');
    assert.equal(t.releveBanc, undefined, 'relevé du banc dépassé par le relevé commun');
    // L133 : les fiches portent leurs insécables (vérifiées par l133-insecables-fiches) ; ici, le contenu.
    const lu = t.description.replace(/[\u00a0\u202f]/g, ' ');
    assert.match(lu, /Testé 2026-12-02/);
    assert.match(lu, a.verdict);
    for (const re of a.mesures) assert.match(lu, re, `${id} : ${re}`);
  });

  test(`L122 — ${id} : rien de privé, une seule fiche`, () => {
    const t = testedTools.find((x) => x.id === id);
    const tout = [t.name, t.description, ...t.tags].join(' ');
    for (const re of PRIVE) assert.doesNotMatch(tout, re, `${id} : ${re}`);
    assert.equal(testedTools.filter((x) => x.id === id || x.url === a.url).length, 1);
  });
}
