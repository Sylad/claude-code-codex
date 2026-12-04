// L101 — sur /case-studies/ (dist) : la carte unslop est dans le groupe « Testé » et nulle part ailleurs, avec son
// verdict, sa licence, le lien GitHub, sans badge d'étoiles ni « Dernier push » datés du relevé commun, sans
// « Case study ». Les dates ISO de la description sont rendues en français. Lit dist : build avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const html = readFileSync(join(DIST, 'case-studies', 'index.html'), 'utf8');
const URL = 'https://github.com/heydamir/unslop';

function groupes() {
  const re = /<h3[^>]*>\s*(Testé|À tester|Sur le radar) · (\d+)\s*<\/h3>/g;
  const t = [...html.matchAll(re)];
  return t.map((m, i) => ({
    statut: m[1],
    corps: html.slice(m.index, i + 1 < t.length ? t[i + 1].index : html.indexOf('</main>', m.index)),
  }));
}
const cartes = (corps) => [...corps.matchAll(/<article[\s\S]*?<\/article>/g)].map((m) => m[0]);
const texte = (h) => h.split('<').map((m) => m.slice(m.indexOf('>') + 1)).join(' ')
  .replaceAll('&nbsp;', ' ').split(/\s/).filter(Boolean).join(' ');

test('L101 — carte unslop dans « Testé » seulement, verdict, licence, sans badge daté ni étude de cas', () => {
  const g = groupes();
  assert.ok(g.length >= 2);
  for (const x of g) {
    const c = cartes(x.corps).find((a) => a.includes(`href="${URL}"`));
    if (x.statut === 'Testé') {
      assert.ok(c, 'carte unslop absente de « Testé »');
      const t = texte(c);
      assert.match(t, /unslop/);
      assert.match(t, /heydamir · CC-BY-4\.0/);
      assert.match(t, /Verdict : skillify/);
      assert.match(t, /Testé 25 novembre 2026/);
      assert.doesNotMatch(c, /★/, 'badge d’étoiles daté du relevé commun');
      assert.doesNotMatch(t, /Dernier push le/);
      assert.doesNotMatch(t, /Case study/);
    } else {
      assert.equal(c, undefined, `carte aussi dans « ${x.statut} »`);
    }
  }
});
