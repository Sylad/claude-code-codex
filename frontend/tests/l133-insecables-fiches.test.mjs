// L133 — typographie française dans la SOURCE de toutes les fiches du catalogue Tools tested (src/data/tools-tested.ts
// et tools-tested-recents.ts) : vu en relecture de L101 le 04-12, la fiche unslop tenait ses « » et « 21,6 k » par
// des insécables, les autres non. Le middleware (L92, src/lib/ponctuation-haute.mjs) lie la ponctuation haute au
// rendu, mais pas les nombres ni les guillemets, et la source est relue telle quelle : elle porte les insécables.
//   - devant « : » : U+00A0 ; devant « ; ? ! » : fine insécable U+202F (mêmes signes que le middleware) ;
//   - après « et avant » : U+00A0 ;
//   - un nombre et son unité (k, Ko, Mo, %, s, px, $…), et les milliers (« 85 000 ») : U+00A0.
//   - les nombres au format français, comme les étoiles des cartes (formatEtoiles) : « 26,8 k étoiles », jamais
//     « 26.8k », « 28k » ni « stars » (suite du 04-12 : trois descriptions écrivaient encore à l'anglaise).
// Le code entre `…` (rendu en <code>) reste tel quel : il se copie comme il est écrit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testedTools } from '../src/data/tools-tested.ts';

const NBSP = '\u00a0';
const FINE = '\u202f';
const UNITE = '(?:k|Ko|Mo|Go|KB|MB|GB|M|%|s|ms|min|h|px|\\$|€|★)(?![\\p{L}\\d])';

/** Écarts typographiques d'un texte de fiche, hors code entre `…` ; chaque écart est cité avec son contexte. */
export function ecartsInsecables(texte) {
  const prose = texte.split(/`[^`]*`/).join('`…`');
  const regles = [
    [/\S[ \t\u202f]+:/gu, 'espace autre que U+00A0 devant « : »'],
    [/\S[ \t\u00a0]+[;?!]/gu, 'espace autre que U+202F devant « ; ? ! »'],
    [/\S[:;?!](?=\s|$)/gu, 'aucune espace devant le signe'],
    [/«(?!\u00a0)/gu, 'pas de U+00A0 après « « »'],
    [/[^\u00a0]»/gu, 'pas de U+00A0 avant « » »'],
    [new RegExp(`\\d[ \\t\\u202f]${UNITE}`, 'gu'), 'nombre séparé de son unité par une espace sécable'],
    [/(?<![\d,.])\d{1,3}[ \t]\d{3}(?!\d)/gu, 'milliers séparés par une espace sécable'],
    [/\d[kKM](?![\p{L}\d])/gu, 'nombre collé à « k » ou « M » (format anglais)'],
    [/(?<![\d.])\d+\.\d+(?=\s?(?:k|K|M|étoiles|stars)(?![\p{L}\d]))/gu, 'point décimal à l\'anglaise (virgule attendue)'],
    [/\bstars\b/gu, '« stars » au lieu de « étoiles »'],
  ];
  return regles.flatMap(([re, quoi]) => [...prose.matchAll(re)].map((m) => {
    const ctx = prose.slice(Math.max(0, m.index - 15), m.index + m[0].length + 10).replace(/\u00a0/g, '⍽').replace(/\u202f/g, '·');
    return `${quoi} : « ${ctx} »`;
  }));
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

test('L133 — toutes les fiches du catalogue Tools tested portent leurs espaces insécables', () => {
  assert.ok(testedTools.length >= 40, `seulement ${testedTools.length} fiches`);
  const fautes = testedTools.flatMap((t) =>
    ['name', 'description'].flatMap((champ) => ecartsInsecables(t[champ]).map((e) => `${t.id}.${champ} — ${e}`)));
  assert.deepEqual(fautes, [], `${fautes.length} écart(s) :\n${fautes.join('\n')}`);
  // La garde voit bien les fiches : des insécables y sont, devant « : » comme dans les nombres.
  const tout = testedTools.map((t) => t.description).join('\n');
  for (const tenu of [`Verdict${NBSP}:`, `21,6${NBSP}k`, `85${NBSP}000`, `«${NBSP}`]) assert.ok(tout.includes(tenu), `« ${tenu} » absent`);
});
