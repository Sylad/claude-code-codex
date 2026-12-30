// L101 — sur /case-studies/ (dist) : la carte unslop est dans le groupe « Testé », une seule fois, et nulle part ailleurs, avec son
// verdict, sa licence, le lien GitHub, sans « Case study ». L126 : ses étoiles et son dernier push sont ceux du
// relevé commun du 30-12 (L53, postérieur au test), donc sans date propre sur la carte.
// Les dates ISO de la description sont rendues en français. Lit dist : build avant.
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

test('L101 — carte unslop dans « Testé » seulement, verdict, licence, étoiles du dernier relevé, sans étude de cas', () => {
  const g = groupes();
  assert.ok(g.length >= 2);
  for (const x of g) {
    const toutes = cartes(x.corps).filter((a) => a.includes(`href="${URL}"`));
    const c = toutes[0];
    if (x.statut === 'Testé') {
      assert.equal(toutes.length, 1, `exactement une carte unslop dans « Testé » (${toutes.length})`);
      const t = texte(c);
      assert.match(t, /unslop/);
      assert.match(t, /heydamir · CC-BY-4\.0/);
      assert.match(t, /Verdict : skillify/);
      assert.match(t, /Testé 25 novembre 2026/);
      assert.match(t, /★ 35,4\sk étoiles · dernier push le 26 décembre 2026/, 'étoiles et push du relevé commun');
      assert.doesNotMatch(t, /relevé le/, 'un seul relevé : pas de date propre sur la carte');
      assert.doesNotMatch(t, /Case study/);
    } else {
      assert.equal(toutes.length, 0, `carte aussi dans « ${x.statut} »`);
    }
  }
});

// Revue r1 (mineur) : unslop, impeccable, hallmark sont « Testé » sans étude de cas ; la définition du statut ne
// doit donc pas en promettre une à chaque outil testé.
test('L101 — définition de « Testé » : protocole de test, étude de cas seulement quand le test a appris du durable', () => {
  const i = html.indexOf('id="outils-testes"');
  const p = html.slice(i).match(/<p[^>]*>((?:(?!<\/p>)[\s\S])*?<strong[^>]*>Testé<\/strong>[\s\S]*?)<\/p>/);
  assert.ok(p, 'définition de « Testé » absente');
  const t = texte(p[1]);
  assert.doesNotMatch(t, /case study écrit|\+ case study/, 'promet une étude de cas à chaque outil testé');
  assert.match(t, /Testé = [^.]*protocole/);
  assert.match(t, /étude de cas quand le test a appris quelque chose de durable/);
});
