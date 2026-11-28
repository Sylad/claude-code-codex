// L119 — suites de L117 : la vidéo « Particules vent » est un enregistrement d'écran, légendé « Capture vidéo du … »
// (nature déclarée `video`, même formateur) ; dans les entrées Nouveautés de L117 et L119, « … » est collé au mot
// qui le précède par une espace insécable, pour ne jamais partir seul à la ligne (390 px).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { legendeCapture, messageCapture } from '../src/lib/etude-fraicheur.mjs';

const D = 'Une description.';
const nb = (s) => s.replace(/[  ]/g, ' ');

test('L119 — formateur : « Capture vidéo du » en français, « Screen recording from » en anglais', () => {
  assert.equal(nb(legendeCapture({ date: '2026-05-11', nature: 'video', carte2d: true, description: D })),
    `Capture vidéo du 11 mai 2026 (carte 2D, avant le globe) — ${D}`);
  assert.equal(nb(legendeCapture({ date: '2026-10-01', nature: 'video', description: D })), `Capture vidéo du 1er octobre 2026 — ${D}`);
  assert.equal(legendeCapture({ date: '2026-05-11', nature: 'video', carte2d: true, description: D, langue: 'en' }),
    `Screen recording from May 11, 2026 (2D map, before the globe) — ${D}`);
  assert.match(messageCapture('Particules', 'video').chargement, /^Capture vidéo « Particules » en cours de chargement/);
});

test('L119 — Nouveautés de L117 et L119 : aucune espace sécable avant « … »', () => {
  const { entries } = JSON.parse(readFileSync(new URL('../public/nouveautes-data/nouveautes.json', import.meta.url), 'utf8'));
  const visees = entries.filter((e) => e.lots.some((l) => l === 'L117' || l === 'L119'));
  assert.equal(visees.length, 2, 'entrées de L117 et L119');
  for (const e of visees) {
    for (const t of [e.title, e.html]) {
      assert.ok(t.includes('…'), `${e.slug} cite « … »`);
      assert.doesNotMatch(t, /[ \t\n]…/, `${e.slug} : espace sécable avant « … »`);
    }
  }
});
