// L72 — Superpowers, en service sans fiche (étude des « meilleurs skills », docs/etudes/) : fiche au catalogue
// Tools tested, télémétrie par défaut signalée avec ses moyens de la couper (code de la v7.0.2 relu le 2026-12-01).
// Le dernier test lit dist : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { testedTools } from '../src/data/tools-tested.ts';

const fiche = () => testedTools.find((t) => t.id === 'superpowers');

test('L72 — fiche Superpowers : source, licence, statut, sans étude de cas', () => {
  const t = fiche();
  assert.ok(t, 'fiche superpowers absente du catalogue');
  assert.equal(t.url, 'https://github.com/obra/superpowers');
  assert.equal(t.license, 'MIT');
  assert.equal(t.category, 'plugin');
  assert.equal(t.status, 'tested');
  assert.equal(t.caseStudyHref, undefined);
  assert.match(t.description, /v7\.0\.2/);
  assert.match(t.description, /2026-12-01/);
  assert.match(t.description, /en service/i);
  assert.match(t.description, /Verdict\u00a0: adopt/);
});

test('L72 — télémétrie par défaut signalée, avec les trois variables qui la coupent', () => {
  const d = fiche().description;
  assert.match(d, /Télémétrie active par défaut/);
  assert.match(d, /logo chargé depuis le site de l'éditeur/);
  for (const v of ['SUPERPOWERS_DISABLE_TELEMETRY', 'DISABLE_TELEMETRY', 'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC']) {
    assert.match(d, new RegExp('`' + v + '(=1)?`'), v);
  }
  assert.ok(fiche().tags.includes('telemetry'));
});

test('L72 — rien de privé dans la fiche', () => {
  const t = fiche();
  const tout = [t.name, t.author, t.description, ...t.tags].join(' ');
  for (const re of [/big-blue|mini-blue|dark-blue|mobi-blue/i, /\bL\d{2,}\b/, /\bD-\d+/, /compte pro/i,
    /\/home\/|~\/|\btmp\//, /sylvain|sladoire/i]) {
    assert.doesNotMatch(tout, re, String(re));
  }
});

test('L72 — /case-studies/ affiche la fiche et son avertissement de télémétrie', () => {
  const html = readFileSync(join(DIST, 'case-studies', 'index.html'), 'utf8');
  // Texte sans balises : on garde ce qui suit chaque « > » jusqu'au « < » suivant (pas de regex à retour arrière).
  const texte = html.split('<').map((morceau) => morceau.slice(morceau.indexOf('>') + 1)).join(' ')
    .replaceAll('&nbsp;', ' ').replaceAll('\u00a0', ' ').split(/\s/).filter(Boolean).join(' ');
  assert.match(texte, /Superpowers/);
  assert.match(texte, /Télémétrie active par défaut/);
  assert.match(texte, /SUPERPOWERS_DISABLE_TELEMETRY=1/);
  assert.match(html, /href="https:\/\/github\.com\/obra\/superpowers"/);
});
