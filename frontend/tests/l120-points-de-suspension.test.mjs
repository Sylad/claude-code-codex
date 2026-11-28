// L120 — dans TOUTES les entrées Nouveautés (titre et texte), « … » est collé au mot qui le précède par une espace
// insécable : une espace ordinaire, une tabulation ou un retour à la ligne avant « … » le laisserait partir seul à la
// ligne sur un téléphone (vu à 390 px dans des entrées du 03-11 et du 23-11).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { entries } = JSON.parse(readFileSync(new URL('../public/nouveautes-data/nouveautes.json', import.meta.url), 'utf8'));

test('L120 — aucune espace sécable avant « … » dans toutes les entrées Nouveautés', () => {
  assert.ok(entries.length > 50, 'le JSON des Nouveautés est lu');
  const fautes = [];
  for (const e of entries) {
    for (const [champ, t] of [['title', e.title], ['html', e.html]]) {
      const m = String(t).match(/.{0,30}[ \t\r\n]…/g);
      if (m) fautes.push(...m.map((x) => `${e.slug} (${champ}) : ${JSON.stringify(x)}`));
    }
  }
  assert.deepEqual(fautes, []);
});

test('L120 — l’entrée de L119 dit « huit autres figures datées » et les deux schémas sans date', () => {
  const e = entries.find((x) => x.lots.includes('L119'));
  assert.ok(e, 'entrée de L119');
  assert.doesNotMatch(e.html, /Les huit images de la page/);
  assert.match(e.html, /huit autres figures datées/);
  assert.match(e.html, /deux schémas, sans date/);
});
