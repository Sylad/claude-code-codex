// L145 — construire le site à une autre date, pour les tests seulement (rien dans le code du site) :
//   cd frontend && CCC_DATE_BUILD=2027-03-01 NODE_OPTIONS="--import $PWD/tests/lib/date-du-build.mjs" \
//     ../scripts/avec-node.sh npx astro build
// Sans CCC_DATE_BUILD, ne fait rien.
import { poserHorloge } from './horloge.mjs';

const jour = process.env.CCC_DATE_BUILD;
if (jour) {
  const depart = /^\d{4}-\d{2}-\d{2}$/.test(jour) ? Date.parse(`${jour}T12:00:00Z`) : NaN;
  if (Number.isNaN(depart)) throw new Error(`CCC_DATE_BUILD : « ${jour} » (attendu AAAA-MM-JJ)`);
  poserHorloge(depart);
}
