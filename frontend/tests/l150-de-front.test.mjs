// L150 — l'aide des balayages (tests/lib/de-front.mjs) ne perd aucun cas, garde leur ordre, borne le nombre de
// pages ouvertes et laisse remonter une erreur. Cas : les vraies adresses du site (frontend/src/lib/langues.mjs
// et les pages de src/pages), pas une liste inventée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { setTimeout as attendre } from 'node:timers/promises';
import { deFront } from './lib/de-front.mjs';

const PAGES = readdirSync(fileURLToPath(new URL('../src/pages/', import.meta.url)), { recursive: true })
  .filter((f) => f.endsWith('.astro')).sort();

test('chaque cas est joué une fois, résultats dans l\'ordre, jamais plus de n à la fois', async () => {
  assert.ok(PAGES.length > 20, `${PAGES.length} pages`);
  let ouverts = 0;
  let max = 0;
  const vus = [];
  const r = await deFront(PAGES, async (p) => {
    max = Math.max(max, ++ouverts);
    vus.push(p);
    // Les premiers cas finissent après les suivants : l'ordre rendu ne doit pas en dépendre.
    await attendre(vus.length % 3 === 1 ? 6 : 1);
    ouverts--;
    return `vu ${p}`;
  }, { n: 4 });
  assert.deepEqual(r, PAGES.map((p) => `vu ${p}`));
  assert.deepEqual([...vus].sort(), PAGES);
  assert.equal(max, 4);
});

test('une erreur remonte, même la dernière, et chaque poste ouvert est refermé', async () => {
  for (const fautif of [PAGES[0], PAGES.at(-1)]) {
    let ouverts = 0;
    let joues = 0;
    await assert.rejects(deFront(PAGES, async (p) => {
      joues++;
      await attendre(1);
      if (p === fautif) throw new Error(`panne sur ${p}`);
    }, { n: 3, ouvrir: () => { ouverts++; return {}; }, fermer: () => { ouverts--; } }), { message: `panne sur ${fautif}` });
    assert.equal(ouverts, 0, 'poste resté ouvert');
    if (fautif === PAGES[0]) assert.ok(joues < PAGES.length, 'la distribution continue après une erreur');
  }
});

test('une ouverture ratée remonte aussi ; aucun cas : rien d\'ouvert', async () => {
  await assert.rejects(deFront(PAGES, () => {}, { ouvrir: () => { throw new Error('contexte refusé'); } }), /contexte refusé/);
  assert.deepEqual(await deFront([], () => assert.fail('joué'), { ouvrir: () => assert.fail('ouvert') }), []);
});

// node --test rapporte un test rouge sous le fichier qui appelle test() : déclaré dans lib/, il ferait rejouer par
// la porte (cadence.yaml, `replay: node --test {files}`) un module sans test, donc vert.
// Repéré à son second argument (options ou corps), qu'un `motif.test(texte)` n'a jamais.
const declareUnTest = (source) => /\btest\(\s*(['"`]).*?\1,\s*(?:\{|\(|async\b|\w+\s*=>)/.test(source);

test('aucun module de tests/lib ne déclare de test : un rouge porte le nom d’un fichier que la porte sait rejouer', () => {
  assert.equal(declareUnTest('await tw.test(`${route}`, () => {});'), true);
  assert.equal(declareUnTest("test('x', () => {});"), true);
  assert.equal(declareUnTest('if (ouvre.test(`s${d}`)) return false;'), false);
  assert.equal(declareUnTest('sousTest(tw, `${route}`, {}, corps);'), false);
  const lib = new URL('./lib/', import.meta.url);
  const fautifs = readdirSync(lib).filter((f) => f.endsWith('.mjs') && declareUnTest(readFileSync(new URL(f, lib), 'utf8')));
  assert.deepEqual(fautifs, []);
});
