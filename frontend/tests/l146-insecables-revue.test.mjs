// L146 — le middleware lie le jour au mois et la ponctuation haute, pas un nombre à son unité : l'insécable
// s'écrit dans la source. Lu ici dans les sources touchées par la revue du 30-12, sans construire le site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ecartsInsecables } from './lib/typo-fr.mjs';
import { actualites } from '../src/data/veille-ecosysteme.mjs';

const DOSSIER = new URL('../src/pages/case-studies/', import.meta.url);
const separes = (texte) => ecartsInsecables(texte).filter((e) => e.startsWith('nombre séparé de son unité'));

// Le texte écrit d'une source : sans les classes (« w-1 h-1 » n'est pas une durée), ni les textes de
// remplacement (jamais coupés à l'écran), ni le code.
const texteEcrit = (source) => source.replace(/\s(?:class(?::list)?|alt)="[^"]*"/g, '')
  .replace(/<(code|pre|style)\b[^>]*>[^]*?<\/\1>/g, ' ');
const lireEtude = (nom) => texteEcrit(readFileSync(new URL(nom, DOSSIER), 'utf8'));

test('L146 — aucune source d’étude de cas ne sépare un nombre de son unité par une espace sécable', () => {
  const etudes = readdirSync(DOSSIER).filter((n) => n.endsWith('.astro'));
  assert.ok(etudes.length > 10);
  assert.deepEqual(etudes.flatMap((n) => separes(lireEtude(n)).map((e) => `${n} : ${e}`)), []);
});

// Les actualités ne passent sous aucune autre garde d'insécables.
test('L146 — aucune actualité de la veille ne sépare un nombre de son unité par une espace sécable', () => {
  assert.ok(actualites.length >= 5);
  assert.deepEqual(actualites.flatMap((a) => separes(`${a.titre}\n${a.texte}`).map((e) => `${a.date} : ${e}`)), []);
});
