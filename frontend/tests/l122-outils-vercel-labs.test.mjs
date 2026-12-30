// L122 — quatre outils vercel-labs testés le 02-12 ajoutés au catalogue Tools tested, d'après leur banc :
// statut, verdict et conditions, mesures et pièges du rapport ; rien de privé ; pas d'étude de cas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testedTools, TOOLS_SURVEYED_AT } from '../src/data/tools-tested.ts';

const ATTENDU = {
  'vercel-skills': {
    status: 'tested',
    category: 'tool',
    url: 'https://github.com/vercel-labs/skills',
    license: 'MIT',
    verdict: /adopt conditionnel/,
    mesures: [
      /1\.10\.0/, /41,8 k étoiles/, /DISABLE_TELEMETRY=1/, /DO_NOT_TRACK=1/,
      /`add --dry-run`[^.]*ignor/, /`install --dry-run`[^.]*fid/, /skills-lock\.json/, /\.agents\//, /`-g`, qui écrirait[^;]*n'a pas été testé/,
    ],
  },
  'vercel-ui': {
    status: 'tested',
    category: 'framework',
    url: 'https://github.com/vercel-labs/ui',
    license: 'Apache-2.0',
    verdict: /reject \+ watchlist/,
    mesures: [/0\.1\.0-beta\.23/, /8,3 k étoiles/, /React 19/, /Tailwind 4/, /130 Ko/, /shadcn/, /WebMCP/],
  },
  'vercel-native': {
    status: 'browsed',
    category: 'framework',
    url: 'https://github.com/vercel-labs/native',
    license: 'Apache-2.0',
    verdict: /reject hard/,
    mesures: [/0\.11\.1/, /7,9 k étoiles/, /Zig/, /Node ≥ 24/, /rien (n'a été )?installé/i, /CLAUDE_CONFIG_DIR/],
  },
  'vercel-agent-desktop': {
    status: 'tested',
    category: 'tool',
    url: 'https://github.com/vercel-labs/agent-desktop',
    license: 'Apache-2.0',
    verdict: /reject \+ watchlist/,
    mesures: [/1\.4\.0/, /27,7 k étoiles/, /arbre d'accessibilité/, /57 commandes/, /sha256/, /UI Automation/, /WPF/],
  },
};

const PRIVE = [
  /big-blue|mini-blue|dark-blue|mobi-blue/i,
  /fonds-ecran/i,
  /\bL\d{2,}\b/,
  /\bD-\d+/,
  /compte pro/i,
  /\/home\/|~\/(?!\.claude\/)|\btmp\//, // ~/.claude/ : chemin générique de Claude Code
  /sylvain/i,
  /sladoire/i,
  /test-tool/,
];

for (const [id, a] of Object.entries(ATTENDU)) {
  test(`L122 — ${id} : statut, verdict, source et mesures du banc`, () => {
    const t = testedTools.find((x) => x.id === id);
    assert.ok(t, `fiche ${id} absente`);
    assert.equal(t.status, a.status);
    assert.equal(t.category, a.category);
    assert.equal(t.author, 'vercel-labs');
    assert.equal(t.url, a.url);
    assert.equal(t.license, a.license);
    assert.equal(t.caseStudyHref, undefined, 'pas d’étude de cas');
    // Étoiles du jour du banc : dans la description. Sur la carte, celles du relevé commun, qui suit le banc (L146, 30-12).
    assert.ok(TOOLS_SURVEYED_AT >= '2026-12-02', 'le badge ★ daterait d’avant le test');
    assert.ok(t.stars > 0, 'étoiles du relevé commun absentes');
    assert.ok(t.lastPush <= TOOLS_SURVEYED_AT, 'dernier push du relevé commun absent ou postérieur au relevé');
    assert.equal(t.releveBanc, undefined, 'relevé du banc dépassé par le relevé commun');
    // L133 : les fiches portent leurs insécables (vérifiées par l133-insecables-fiches) ; ici, le contenu.
    const lu = t.description.replace(/[\u00a0\u202f]/g, ' ');
    assert.match(lu, /2026-12-02/);
    assert.match(lu, a.verdict);
    for (const re of a.mesures) assert.match(lu, re, `${id} : ${re}`);
  });

  test(`L122 — ${id} : rien de privé dans la fiche`, () => {
    const t = testedTools.find((x) => x.id === id);
    const tout = [t.name, t.description, ...t.tags].join(' ');
    for (const re of PRIVE) assert.doesNotMatch(tout, re, `${id} : ${re}`);
  });
}

test('L122 — un seul exemplaire de chaque fiche, et des identifiants uniques dans tout le catalogue', () => {
  const ids = testedTools.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'identifiant en double');
  for (const id of Object.keys(ATTENDU)) assert.equal(ids.filter((x) => x === id).length, 1, id);
});

// L122/t1 — le banc (étape 1) : `add` n'écrit que `.claude/skills/` et le verrou ; c'est `install` (étape 4) qui écrit `.agents/skills/`.
test('L122/t1 — skills : la copie dans .agents/skills est attribuée à install, pas à add', () => {
  const d = testedTools.find((t) => t.id === 'vercel-skills').description;
  const add = d.slice(d.indexOf('`add <dépôt>'), d.indexOf('`list`'));
  assert.ok(add.length > 0, 'phrase sur `add` trouvée');
  assert.ok(!/\.agents/.test(add), `la phrase sur add ne doit pas citer .agents : ${add}`);
  assert.match(add, /rien d'autre/);
  assert.match(d, /`install` restaure depuis le verrou dans `\.agents\/skills\/`/);
});
