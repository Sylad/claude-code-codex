// L142 — page /ce-qu-on-apprend/ du site construit : chaque leçon du JSON versionné, ses quatre champs et sa
// date ; servie aussi sous /en/. Lit dist : lancer `npx astro build` avant. Le pied de page et le défilement
// horizontal sont tenus par navbar.e2e et l12-gabarit-ux.e2e.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { espacesOrdinaires } from '../src/lib/jour-mois.mjs';

const releve = JSON.parse(readFileSync(new URL('../src/data/lecons.json', import.meta.url), 'utf8'));
const texte = (html) => espacesOrdinaires(html.replace(/<[^<>]+>/g, ''))
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\u00ad/g, '').replace(/\s+/g, ' ');

test('lecture du HTML : « < », « > » et « & » d’une leçon se relisent tels quels', () => {
  assert.equal(texte('<p>un seuil &lt; 5 % &amp; une garde &gt; 2, &amp;lt; compris</p>'), 'un seuil < 5 % & une garde > 2, &lt; compris');
});

for (const page of ['ce-qu-on-apprend', 'en/ce-qu-on-apprend']) {
  test(`/${page}/ : une carte par leçon, dans l’ordre, avec règle, quand, mécanisme, chiffre et date`, () => {
    const html = readFileSync(join(DIST, page, 'index.html'), 'utf8');
    const cartes = html.split('<article').slice(1).map((a) => a.slice(0, a.indexOf('</article>'))).filter((a) => a.includes('data-lecon'));
    assert.equal(cartes.length, releve.lecons.length);
    assert.equal(/data-vide/.test(html), releve.lecons.length === 0);
    releve.lecons.forEach((l, i) => {
      for (const c of ['regle', 'quand', 'mecanisme', 'chiffre']) assert.ok(texte(cartes[i]).includes(espacesOrdinaires(l[c])), `leçon ${i + 1} : ${c}`);
      assert.ok(cartes[i].includes(`datetime="${l.date}"`), `leçon ${i + 1} : date`);
    });
    assert.ok(html.includes(`datetime="${releve.releve}"`), 'date du relevé');
  });
}
