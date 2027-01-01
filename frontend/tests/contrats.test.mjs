// Contrats de lot rendus (.cadence/contrats/<lot>.json) : un point « fait » ne cite pas une preuve qui ne le montre pas.
// Source : .cadence/contrats/L68.json, le vrai contrat, et la revue de L68 du 01-01-2027 (défaut 1) : les points « commande
// exacte » et « sha des fronts » étaient dits faits, alors que l'étude legacy-scan n'a jamais contenu ni l'une ni l'autre.
// Si l'étude les reçoit un jour, ce test change avec elle. Un contrat rejoué, sans rendu ou sans ces points, passe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ABSENTS = ['garder la commande exacte', 'le sha des fronts'];
const points = JSON.parse(readFileSync(new URL('../../.cadence/contrats/L68.json', import.meta.url), 'utf8')).points;
/** Points (par leur citation, champ fixe) dits faits, ou non faits sans raison. */
const malRendus = (liste) => liste
  .filter((p) => ABSENTS.includes(p.citation) && p.rendu && (p.rendu.fait !== false || !p.rendu.raison))
  .map((p) => p.n);

test('contrat L68 : la commande exacte et le sha des fronts, absents de l’étude, ne sont pas dits « faits »', () => {
  assert.deepEqual(malRendus(points), []);
});

test('la garde voit le rendu de la revue et une raison vide, et laisse un contrat pas encore rendu', () => {
  const [citation] = ABSENTS;
  const preuve = 'docs/etudes/modern-web-guidance-legacy-scan.md:54';
  assert.deepEqual(malRendus([{ n: 57, citation, rendu: { fait: true, preuve } }]), [57]);
  assert.deepEqual(malRendus([{ n: 57, citation, rendu: { fait: false, raison: '' } }]), [57]);
  assert.deepEqual(malRendus([{ n: 57, citation }]), []);
});
