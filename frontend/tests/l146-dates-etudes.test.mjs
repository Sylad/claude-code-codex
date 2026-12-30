// L146 — une étude dont le texte a changé porte la date de ce changement : « Mis à jour le … » ne précède
// ni les dates que la page cite, ni la revue du 30-12 pour les études que cette revue a complétées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DOSSIER = new URL('../src/pages/case-studies/', import.meta.url);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const etudes = readdirSync(DOSSIER).filter((n) => n.endsWith('.astro')).map((n) => {
  const texte = readFileSync(new URL(n, DOSSIER), 'utf8').replace(/&nbsp;|\s+/g, ' ');
  // La date est lue dans la seule balise EtudeFraicheur : une étude sans date (dépôt privé) en suit une autre.
  return { nom: n.replace('.astro', ''), texte, maj: texte.match(/<EtudeFraicheur (?:(?!\/>).)*?\bdate="(\d{4}-\d{2}-\d{2})"/)?.[1] };
});

/** Dates « 30 décembre 2026 » d'un texte, en « AAAA-MM-JJ ». */
const citees = (texte) => [...texte.matchAll(new RegExp(`(\\d{1,2})(?:er)? (${MOIS.join('|')}) (20\\d\\d)`, 'g'))]
  .map(([, j, m, a]) => `${a}-${String(MOIS.indexOf(m) + 1).padStart(2, '0')}-${j.padStart(2, '0')}`);

test('L146 — aucune étude ne cite une date postérieure à sa « Mis à jour le »', () => {
  const datees = etudes.filter((e) => e.maj);
  assert.ok(datees.length > 10);
  assert.deepEqual(datees.flatMap((e) => citees(e.texte).filter((d) => d > e.maj).map((d) => `${e.nom} : ${d} > ${e.maj}`)), []);
});

test('L146 — les études complétées par la revue du 30-12 sont datées d’elle au moins', () => {
  for (const nom of ['ccproxy', 'drona23-token-efficient', 'ruflo', 'token-optimizers-2026', 'warhammer40k']) {
    const { maj } = etudes.find((e) => e.nom === nom);
    assert.ok(maj >= '2026-12-30', `${nom} : mise à jour du ${maj}`);
  }
});
