// L154 — noms de modèles périmés. Lit dist : `npx astro build` avant.
// Données : docs/etudes/modeles-2026-12-31.md (relevé de la page des modèles d'Anthropic du 31-12-2026) et
// scripts/lib/claude.ts (modèle réellement appelé par le batch hebdomadaire).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

const depot = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const texte = (p) => readFileSync(join(DIST, p, 'index.html'), 'utf8')
  .replace(/<[^<>]+>/g, ' ').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ');
/** Identifiant sans sa date, et gamme : le modèle peut n'avoir qu'un chiffre de version (claude-sonnet-5). */
const MODELE_DU_SCRIPT = /^const MODEL = "(claude-([a-z]+)-\d+(?:-\d{1,2})?)(?:-\d{8})?"/m;

test('L154 — hermes-agent : le Sonnet le plus récent est celui du relevé, avec le jour du relevé', () => {
  const [, sonnet] = depot('docs/etudes/modeles-2026-12-31.md').match(/^\| Sonnet \| Claude (Sonnet \d\.\d) \|/m);
  for (const p of ['case-studies/hermes-agent', 'en/case-studies/hermes-agent']) {
    const t = texte(p);
    assert.ok(t.includes(`(juin 2026 ; au 31 décembre 2026, le plus récent est ${sonnet})`), `${p} : ${t.match(/branché en live.{0,140}/)?.[0]}`);
    assert.doesNotMatch(t, /modèle actuel/, `${p} : « actuel » sans date se périme`);
  }
});

test('L154 — README : le modèle des résumés est celui que le script appelle', () => {
  const [, id, famille] = depot('scripts/lib/claude.ts').match(MODELE_DU_SCRIPT);
  const readme = depot('README.md').replace(/\s+/g, ' ');
  const nom = famille[0].toUpperCase() + famille.slice(1);
  assert.ok(readme.includes(`résume les nouveautés via Claude ${nom},`), readme.match(/résume les nouveautés.{0,40}/)?.[0]);
  assert.ok(readme.includes(`\`${id}\``), `${id} absent du README`);
});

test('L154 — le modèle du script se lit avec ou sans version mineure, avec ou sans date', () => {
  // La vraie ligne du script, où seul l'identifiant change (identifiants de la page des modèles d'Anthropic,
  // sauf le dernier : forme datée sans version mineure).
  const ligne = depot('scripts/lib/claude.ts').match(/^const MODEL = "[^"]+";$/m)[0];
  for (const [id, attendu] of [
    ['claude-haiku-4-5-20251001', ['claude-haiku-4-5', 'haiku']],
    ['claude-haiku-5-5', ['claude-haiku-5-5', 'haiku']],
    ['claude-sonnet-5', ['claude-sonnet-5', 'sonnet']],
    ['claude-haiku-5-20270101', ['claude-haiku-5', 'haiku']],
  ]) assert.deepEqual(ligne.replace(/"[^"]+"/, `"${id}"`).match(MODELE_DU_SCRIPT)?.slice(1), attendu, id);
});
