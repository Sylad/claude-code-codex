// L122 — sur /case-studies/ (dist) : les trois outils testés sont dans le groupe « Testé », Native SDK dans
// « Sur le radar », chacun avec son verdict, sans badge d'étoiles daté du relevé commun. Lit dist : build avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { testedTools } from '../src/data/tools-tested.ts';

const html = readFileSync(join(DIST, 'case-studies', 'index.html'), 'utf8');

// Découpe la liste des outils en groupes, d'après les intertitres « <Statut> · <n> ».
function groupes() {
  const re = /<h3[^>]*>\s*(Testé|À tester|Sur le radar) · (\d+)\s*<\/h3>/g;
  const t = [...html.matchAll(re)];
  return t.map((m, i) => ({
    statut: m[1],
    n: Number(m[2]),
    corps: html.slice(m.index, i + 1 < t.length ? t[i + 1].index : html.indexOf('</main>', m.index)),
  }));
}
const cartes = (corps) => [...corps.matchAll(/<article[\s\S]*?<\/article>/g)].map((m) => m[0]);
const carteDe = (corps, url) => cartes(corps).find((c) => c.includes(`href="${url}"`));

const PLACE = {
  'https://github.com/vercel-labs/skills': ['Testé', 'adopt conditionnel'],
  'https://github.com/vercel-labs/ui': ['Testé', 'reject + watchlist'],
  'https://github.com/vercel-labs/agent-desktop': ['Testé', 'reject + watchlist'],
  'https://github.com/vercel-labs/native': ['Sur le radar', 'reject hard'],
};

test('L122 — chaque groupe annonce le nombre de cartes qu’il contient, d’après le catalogue', () => {
  const g = groupes();
  assert.ok(g.length >= 2);
  for (const { statut, n, corps } of g) {
    assert.equal(cartes(corps).length, n, statut);
  }
  const radar = g.find((x) => x.statut === 'Sur le radar');
  assert.equal(radar.n, testedTools.filter((t) => t.status === 'browsed').length);
});

for (const [url, [statut, verdict]] of Object.entries(PLACE)) {
  test(`L122 — ${url} : carte dans « ${statut} » seulement, avec son verdict, sans badge d’étoiles`, () => {
    const g = groupes();
    for (const x of g) {
      const c = carteDe(x.corps, url);
      if (x.statut === statut) {
        assert.ok(c, `carte absente de « ${statut} »`);
        assert.ok(c.includes(verdict), `verdict « ${verdict} » absent de la carte`);
        assert.doesNotMatch(c, /★/, 'badge d’étoiles daté du relevé commun');
        assert.doesNotMatch(c, /Case study/);
      } else {
        assert.equal(c, undefined, `carte aussi dans « ${x.statut} »`);
      }
    }
  });
}
