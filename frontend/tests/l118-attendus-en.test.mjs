// L118 — les attentes QA des pages /en/ (docs/qa/expectations.md) restent écrites et alignées sur la source
// du rendu : bandeau, contrôle de langue, 404 anglaise. Proposé par la QA de L112 (28-11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { libelles } from '../src/lib/libelles-site.mjs';
import { TRADUITES } from '../src/lib/langues.mjs';
import { readFile } from 'node:fs/promises';

const md = readFileSync(join(import.meta.dirname, '..', '..', 'docs', 'qa', 'expectations.md'), 'utf8');
const sections = md.split(/^## /m);
const section = (nom) => sections.find((b) => b.startsWith(nom));

test('L118 — section /en/<route>/ : bandeau, contrôle unique, liens sous /en/, interdits', () => {
  const bloc = section('/en/<route>/');
  assert.ok(bloc, 'section /en/<route>/ absente');
  for (const ligne of ['shows:', 'never:']) assert.match(bloc, new RegExp(`^${ligne}`, 'm'));
  assert.ok(bloc.includes(`« ${libelles('en').nonTraduite.titre} »`), 'le bandeau cité doit être celui du rendu');
  assert.match(bloc, /\[data-non-traduite\]/);
  assert.match(bloc, /<div lang="fr">/);
  assert.match(bloc, /\[data-selecteur-langue\]/);
  assert.match(bloc, /un seul contrôle de langue/);
  assert.ok(bloc.includes(`« ${libelles('en').langue} »`), 'intitulé du groupe dans le menu du téléphone');
  for (const adresse of TRADUITES) assert.ok(bloc.includes(`/en${adresse}`), `page traduite ${adresse} non citée`);
  for (const { label } of libelles('en').barre) assert.ok(bloc.includes(label), `libellé anglais « ${label} » absent`);
  const never = bloc.split(/^never:/m)[1].split('\n')[0];
  assert.match(never, /sélecteur de langue dans main/);
  assert.match(never, /lien \/en\/.*4xx/);
});

test('L118 — section /en/<route inexistante>/ : textes de la 404 anglaise identiques au rendu', async () => {
  const bloc = section('/en/<route inexistante>/');
  assert.ok(bloc, 'section 404 anglaise absente');
  const source = await readFile(join(import.meta.dirname, '..', 'src', 'contenus', 'page-404.mjs'), 'utf8');
  for (const texte of ['This page does not exist', 'Back to the home page']) {
    assert.ok(source.includes(texte), `« ${texte} » n'est plus dans page-404.mjs`);
    assert.ok(bloc.includes(`« ${texte} »`), `« ${texte} » absent de la section`);
  }
  assert.match(bloc, /statut 404/);
  assert.match(bloc, /vers \/en\//);
});
