// L133 — typographie française dans la SOURCE de toutes les fiches du catalogue Tools tested (src/data/tools-tested.ts
// et tools-tested-recents.ts) : vu en relecture de L101 le 04-12, la fiche unslop tenait ses « » et « 21,6 k » par
// des insécables, les autres non. Le middleware (L92, src/lib/ponctuation-haute.mjs) lie la ponctuation haute au
// rendu, mais pas les nombres ni les guillemets, et la source est relue telle quelle : elle porte les insécables.
//   - devant « : » : U+00A0 ; devant « ; ? ! » : fine insécable U+202F (mêmes signes que le middleware) ;
//   - après « et avant » : U+00A0 ;
//   - un nombre et son unité (k, Ko, Mo, %, s, px, $…), et les milliers (« 85 000 », « 7 939 ») : U+00A0, jamais
//     collés (« 95% », « 5h ») ni sans séparateur (« 31363 ») ; virgule décimale (« 0,65 », « 1,8 Go »), le symbole
//     monétaire après le nombre (« 0,10 $ ») ; les numéros de version gardent leur point (v3.1.1, Opus 4.7).
//   - les nombres au format français, comme les étoiles des cartes (formatEtoiles) : « 26,8 k étoiles », jamais
//     « 26.8k », « 28k » ni « stars » (suite du 04-12 : trois descriptions écrivaient encore à l'anglaise).
// Le code entre `…` (rendu en <code>) reste tel quel : il se copie comme il est écrit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testedTools } from '../src/data/tools-tested.ts';
import { splitCode } from '../src/lib/inline-code.mjs';

const NBSP = '\u00a0';
const FINE = '\u202f';
const UNITES = 'k|Ko|Mo|Go|KB|MB|GB|M|%|s|ms|min|h|px|\\$|€|★';
const UNITE = `(?:${UNITES})(?![\\p{L}\\d])`;
// Unité collée au nombre (« 95% », « 4.7s », « 5h/hebdo ») ; « k » et « M » collés ont leur propre règle.
const UNITE_COLLEE = /\d(?:Ko|Mo|Go|KB|MB|GB|%|ms|min|s|h|px|\$|€|★)(?![\p{L}\d])/gu;
// Un point entre deux chiffres est un point décimal à l'anglaise (« 0.65 », « 1.8 GB », « 0.22s », « 97.9% »), quel
// que soit ce qui suit, sauf dans un numéro de version : collé à une lettre ou un trait (v0.8.0, llama3.1, FSL-1.1),
// à plusieurs points (3.6.30), suivi d'un trait (3.7-alpha), ou après un nom de produit ou de licence qui le versionne.
const VERSIONNES = ['Apache', 'CC BY', 'Opus', 'Sonnet', 'Haiku', 'Fable', 'Claude', 'React', 'Tailwind', 'Zig', 'axe-core', 'Node', 'Python'];
const POINT_DECIMAL = new RegExp(`(?<![\\p{L}\\d.\\-])(?<!(?:${VERSIONNES.join('|')}) )\\d+\\.\\d+(?![\\d.]|-)`, 'gu');
// Milliers : groupés par U+00A0 (« 7 939 », « 31 363 »). Sans séparateur, ou avec une autre espace, c'est un écart. Restent
// libres : les années (1900 à 2099, souvent dans une date 2026-09-18), un port (« port 8181 », « ports 3456/3458 ») et
// un nom de produit (« RTX 5090 »).
const MILLIERS_COLLES = /(?<![\d,.\p{L}#/:])(?<!(?:ports?|RTX) )(?!(?:19|20)\d\d(?!\d))\d{4,}(?![\d.,])/gu;
// URL en clair : jamais d'insécable dedans (le lien ne marcherait plus) ; masquée ensuite, comme le code.
const URL_EN_CLAIR = /https?:\/\/[^\s`]+/gu;

/**
 * Écarts typographiques d'un texte de fiche ; chaque écart est cité avec son contexte. Le code entre `…` (découpé
 * comme au rendu, `splitCode`) et les URL en clair ne sont pas de la prose : on n'y exige rien, mais une insécable
 * y est un écart (une commande ou une adresse copiée ne marcherait plus).
 */
export function ecartsInsecables(texte) {
  const parts = splitCode(texte);
  const ecarts = [];
  const cite = (src, index, long) =>
    src.slice(Math.max(0, index - 15), index + long + 10).replace(/\u00a0/g, '⍽').replace(/\u202f/g, '·');
  parts.forEach((part, k) => {
    if (k % 2 && /[\u00a0\u202f]/u.test(part)) ecarts.push(`insécable dans du code entre accents graves : « ${cite(part, 0, part.length)} »`);
  });
  let prose = parts.filter((_, k) => k % 2 === 0).join('`…`');
  for (const m of prose.matchAll(/https?:\/\/[^\s`]*[\u00a0\u202f](?![\s:;?!»]|$)/gu)) {
    ecarts.push(`insécable dans une URL : « ${cite(prose, m.index, m[0].length)} »`);
  }
  prose = prose.replace(URL_EN_CLAIR, '‹url›');
  const regles = [
    [/\S(?!\u00a0:)\s+:/gu, 'espace autre que U+00A0 devant « : »'],
    [/\S(?!\u202f[;?!])\s+[;?!]/gu, 'espace autre que U+202F devant « ; ? ! »'],
    [/\S[:;?!](?=\s|$)/gu, 'aucune espace devant le signe'],
    [/[\p{L})»"’][:;?!](?=[\p{L}«»()"’,.])/gu, 'signe collé au mot qui le suit'],
    [/«(?!\u00a0)/gu, 'pas de U+00A0 après « « »'],
    [/[^\u00a0]»/gu, 'pas de U+00A0 avant « » »'],
    [new RegExp(`\\d[ \\t\\u202f]${UNITE}`, 'gu'), 'nombre séparé de son unité par une espace sécable'],
    [UNITE_COLLEE, 'unité collée au nombre (U+00A0 attendue)'],
    [/(?<![\d,.])\d{1,3}[ \t\u202f]\d{3}(?!\d)/gu, 'milliers séparés par une autre espace que U+00A0'],
    [MILLIERS_COLLES, 'milliers non groupés (U+00A0 attendue)'],
    [/\d[kKM](?![\p{L}\d])/gu, 'nombre collé à « k » ou « M » (format anglais)'],
    [POINT_DECIMAL, 'point décimal à l\'anglaise (virgule attendue)'],
    [/\$\s?\d/gu, 'symbole monétaire devant le nombre (« 0,10 $ » attendu)'],
    [/\bstars\b/gu, '« stars » au lieu de « étoiles »'],
  ];
  for (const [re, quoi] of regles) {
    for (const m of prose.matchAll(re)) ecarts.push(`${quoi} : « ${cite(prose, m.index, m[0].length)} »`);
  }
  return ecarts;
}

test('L133 — le détecteur voit chaque espace sécable et laisse passer le code, les ratios et les noms de commande', () => {
  assert.deepEqual(ecartsInsecables(`Verdict${NBSP}: oui${FINE}; vraiment${FINE}? Oui${FINE}! «${NBSP}x${NBSP}» 21,6${NBSP}k, 85${NBSP}000, 16${NBSP}s, 40${NBSP}%.`), []);
  // Code, ratios, noms de commande : rien à lier.
  assert.deepEqual(ecartsInsecables('`a ? b : c ; d` contrastes 2,2:1, /sc:*, llama3.1:8b, 2 skills, 26 et 10'), []);
  const un = (t) => ecartsInsecables(t).length;
  assert.equal(un('Verdict : oui'), 1, 'espace ordinaire devant « : »');
  assert.equal(un(`Verdict${FINE}: oui`), 1, 'fine insécable devant « : » (L132 : régression)');
  assert.equal(un('oui ; non'), 1);
  assert.equal(un(`oui${NBSP}; non`), 1, 'U+00A0 devant « ; » : la fine est attendue');
  assert.equal(un('quoi ?'), 1);
  assert.equal(un('ah !'), 1);
  assert.equal(un('Verdict: oui'), 1, 'deux-points collés au mot');
  assert.equal(un('« x »'), 2);
  assert.equal(un('21,6 k étoiles'), 1);
  assert.equal(un('188 MB'), 1);
  assert.equal(un('40 %'), 1);
  assert.equal(un('0,51 $'), 1);
  assert.equal(un('85 000 skills'), 1);
  // Nombres à l'anglaise (suite L133 du 04-12).
  assert.equal(un('26.8k étoiles'), 2, 'point décimal et « k » collé');
  assert.equal(un('28k étoiles'), 1);
  assert.equal(un('Gemini 2M'), 1);
  assert.equal(un(`6,2${NBSP}k stars`), 1, '« stars »');
  assert.equal(un(`2.3${NBSP}k étoiles`), 1);
  assert.equal(un('32k tokens'), 1);
  // Versions et noms de modèle ne sont pas des nombres : rien à signaler.
  assert.deepEqual(ecartsInsecables(`v0.8.0, 3.7-alpha, llama3.1:8b, qwen3:32b, 26,8${NBSP}k étoiles, 2${NBSP}M`), []);
});

// 3e passe (revue Codex du 04-12) : un cas par motif que la garde laissait passer ; chacun rouge avant le durcissement.
const signale = (texte, motif) => {
  const e = ecartsInsecables(texte);
  assert.ok(e.some((x) => x.startsWith(motif)), `« ${texte} » : « ${motif} » attendu, vu ${JSON.stringify(e)}`);
};

test('L133 — unité collée au nombre, sans aucune espace', () => {
  for (const t of ['188MB', '5h/hebdo', '95% reduction', '60-90% de tokens', '-80% tokens', '4,7s', '120ms', '3min', '12px', '9€']) {
    signale(t, 'unité collée au nombre');
  }
  // Tenue : U+00A0 entre le nombre et l'unité ; les noms qui finissent par une lettre d'unité ne sont pas des unités.
  assert.deepEqual(ecartsInsecables(`188${NBSP}MB, 5${NBSP}h, 95${NBSP}%, -80${NBSP}%, 4,7${NBSP}s, H100, e2e, i18n, 2xs`), []);
});

test('L133 — point décimal à l\'anglaise, quel que soit ce qui suit', () => {
  for (const t of ['risk 0.65, output', `Footprint 1.8${NBSP}GB.`, '0.22s', '97.9%', `build 4.7${NBSP}s`, 'Opus 4.7 pour 1.5 fois']) {
    signale(t, 'point décimal à l\'anglaise');
  }
  assert.equal(ecartsInsecables('0.22s').length, 2, 'point décimal ET unité collée');
  // Versions : collées à une lettre ou un trait, à plusieurs points, suivies d'un trait, ou après un nom de produit.
  assert.deepEqual(ecartsInsecables('v3.1.1, + 3.6.30 —, 0.20.0-next, FSL-1.1-Apache-2.0, Apache 2.0, CC BY 4.0, Opus 4.7, Sonnet 4.6, React 19.3, Zig 0.16, axe-core 4.12'), []);
});

test('L133 — symbole monétaire devant le nombre', () => {
  signale('pour ~$0.10 (cache)', 'symbole monétaire devant le nombre');
  signale('pour ~$0.10 (cache)', 'point décimal à l\'anglaise');
  assert.deepEqual(ecartsInsecables(`pour 0,10${NBSP}$ environ`), []);
});

test('L133 — milliers non groupés ou groupés par une autre espace que U+00A0', () => {
  for (const t of ['7939 edges', '6000 lignes', '31363 lignes', '106000 étoiles']) signale(t, 'milliers non groupés');
  signale(`85${FINE}000`, 'milliers séparés par une autre espace');
  signale('85 000', 'milliers séparés par une autre espace');
  // Tenu : U+00A0 ; libres : années et dates, ports, nom de produit, nombres de moins de quatre chiffres.
  assert.deepEqual(ecartsInsecables(`7${NBSP}939 edges, 31${NBSP}363 lignes, en 2026, le 2026-09-18, port 8181, ports 3456/3458, port 24843, RTX 5090, 929 nodes`), []);
});

test('L133 — signe collé au mot qui le suit, ou espace sécable avant l\'insécable', () => {
  signale(`Noté:«${NBSP}oui${NBSP}»`, 'signe collé au mot qui le suit');
  signale('(vraiment!)', 'signe collé au mot qui le suit');
  signale('oui;non', 'signe collé au mot qui le suit');
  signale(`Verdict ${NBSP}: oui`, 'espace autre que U+00A0 devant « : »');
  signale(`oui ${FINE}; non`, 'espace autre que U+202F devant « ; ? ! »');
  assert.deepEqual(ecartsInsecables(`Noté${NBSP}: «${NBSP}oui${NBSP}» (vraiment${FINE}!) /sc:*`), []);
});

test('L133 — code entre accents graves et URL : intacts, sans insécable, et la prose autour reste lue', () => {
  signale(`lance \`npx${NBSP}vibe-kanban\``, 'insécable dans du code entre accents graves');
  signale(`lance \`npm${FINE}test\``, 'insécable dans du code entre accents graves');
  // Un accent grave collé entre deux lettres est une apostrophe, pas du code : la prose qui suit est lue.
  signale('L’exemple We`re ! Utilise `npm test`.', 'espace autre que U+202F devant « ; ? ! »');
  signale(`voir https://example.test/a${NBSP}/b`, 'insécable dans une URL');
  // Une URL n'est pas de la prose : « stars » ou « : » y restent ; l'insécable qui la suit devant « : » est permise.
  assert.deepEqual(ecartsInsecables(`voir https://example.test/stars?x=1:2${NBSP}: \`npx vibe-kanban\``), []);
});

test('L133 — toutes les fiches du catalogue Tools tested portent leurs espaces insécables', () => {
  assert.ok(testedTools.length >= 40, `seulement ${testedTools.length} fiches`);
  const fautes = testedTools.flatMap((t) =>
    ['name', 'description'].flatMap((champ) => ecartsInsecables(t[champ]).map((e) => `${t.id}.${champ} — ${e}`)));
  assert.deepEqual(fautes, [], `${fautes.length} écart(s) :\n${fautes.join('\n')}`);
  // La garde voit bien les fiches : des insécables y sont, devant « : » comme dans les nombres.
  const tout = testedTools.map((t) => t.description).join('\n');
  for (const tenu of [`Verdict${NBSP}:`, `21,6${NBSP}k`, `85${NBSP}000`, `«${NBSP}`]) assert.ok(tout.includes(tenu), `« ${tenu} » absent`);
});

// Revue Claude de la 3e passe : deux études de cas écrivaient encore les étoiles à l'anglaise.
test('L133 — études drona23 et claude-mem : étoiles au format français', () => {
  for (const [page, tenu] of [['drona23-token-efficient', `6,1${NBSP}k étoiles`], ['claude-mem', `106${NBSP}k étoiles`]]) {
    const src = readFileSync(new URL(`../src/pages/case-studies/${page}.astro`, import.meta.url), 'utf8');
    assert.ok(src.includes(tenu), `${page} : « ${tenu} » absent`);
    assert.doesNotMatch(src, /\d(?:[.,]\d+)?\s?k stars/u, `${page} : étoiles à l'anglaise`);
  }
});
