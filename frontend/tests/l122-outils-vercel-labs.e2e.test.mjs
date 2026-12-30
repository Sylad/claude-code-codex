// L122 — sur /case-studies/ (dist) : les trois outils testés sont dans le groupe « Testé », Native SDK dans
// « Sur le radar », chacun avec son verdict ; L126 : ses étoiles sont celles du dernier relevé, du banc ou
// commun ; depuis L146, le relevé commun du 30-12, daté en tête de la liste et non sur la carte. Lit dist : build avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { testedTools } from '../src/data/tools-tested.ts';
import { formatEtoiles } from '../src/lib/format-etoiles.mjs';
import { formatDay } from '../src/lib/format-date.mjs';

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
  test(`L122 — ${url} : carte dans « ${statut} » seulement, avec son verdict et les étoiles du dernier relevé`, () => {
    const g = groupes();
    for (const x of g) {
      const c = carteDe(x.corps, url);
      if (x.statut === statut) {
        assert.ok(c, `carte absente de « ${statut} »`);
        assert.ok(c.includes(verdict), `verdict « ${verdict} » absent de la carte`);
        const t = c.split('<').map((m) => m.slice(m.indexOf('>') + 1)).join(' ').replaceAll('&nbsp;', ' ').split(/\s/).filter(Boolean).join(' ');
        const outil = testedTools.find((o) => o.url === url);
        const etoiles = formatEtoiles(outil.stars, 'fr').replace('\u00a0', ' ');
        const push = formatDay(outil.lastPush).split(/\s/).join(' ');
        assert.ok(t.includes(`★ ${etoiles} étoiles · dernier push le ${push}`), `relevé du 30-12 absent : ${t.slice(0, 200)}`);
        assert.doesNotMatch(t, /\(relevé le/, 'relevé du banc dépassé par le relevé commun');
        assert.doesNotMatch(c, /Case study/);
      } else {
        assert.equal(c, undefined, `carte aussi dans « ${x.statut} »`);
      }
    }
  });
}
