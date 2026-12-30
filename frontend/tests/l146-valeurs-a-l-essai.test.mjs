// L146 — ce qu'une fiche dit « à l'essai » (ou « à la lecture ») est ce qui se voyait ce jour-là : la revue du 30-12
// y avait recopié des valeurs d'un relevé postérieur. Valeurs d'origine : commits a1f6d3e (20-05) et e6944cb (11-05).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testedTools } from '../src/data/tools-tested.ts';

const fiche = (href) => readFileSync(new URL(`../src/pages${href}.astro`, import.meta.url), 'utf8').replace(/&nbsp;|\s+/g, ' ');
const outil = (id) => testedTools.find((t) => t.id === id);

test('L146 — drona23 : les chiffres de la lecture de mai sont ceux de mai, pas ceux de juin', () => {
  const lecture = fiche(outil('claude-token-efficient').caseStudyHref).match(/À la lecture \(mai 2026\) : ([^;]+);/);
  assert.ok(lecture, 'la fiche ne dit plus ce qui se voyait à la lecture de mai');
  assert.match(lecture[1], /^5,4 k étoiles, MIT/);
  assert.doesNotMatch(lecture[1], /juin|6[.,]1 ?k/);
});

test('L146 — TanStack Start : la version essayée est celle du 11 mai, v1.167', () => {
  // La version courante et sa date changent à chaque relevé : seule la version essayée est figée.
  const essayees = [...outil('tanstack-start').description.matchAll(/v([0-9.]+) à l['’]essai/g)].map((m) => m[1]);
  assert.deepEqual(essayees, ['1.167']);
});

test('L146 — un outil seulement parcouru ne parle pas d’un essai, ni sur sa carte ni dans sa fiche', () => {
  const ESSAI = /à l['’]essai|(à|de|lors de) notre essai|au test\b/i;
  const parcourus = testedTools.filter((t) => t.status === 'browsed');
  assert.ok(parcourus.length >= 5);
  for (const t of parcourus) {
    assert.doesNotMatch(t.description, ESSAI, t.id);
    if (t.caseStudyHref) assert.doesNotMatch(fiche(t.caseStudyHref), ESSAI, t.caseStudyHref);
  }
});
