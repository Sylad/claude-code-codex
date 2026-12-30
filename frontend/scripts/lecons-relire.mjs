// L142 — relecture des leçons de lecons-publiques.jsonl : une leçon n'est publiée qu'une fois relue.
// Depuis la racine :
//   scripts/avec-node.sh node frontend/scripts/lecons-relire.mjs <lecons-publiques.jsonl>
//     affiche EN ENTIER chaque leçon non relue (ou modifiée depuis sa relecture), avec son empreinte ;
//   scripts/avec-node.sh node frontend/scripts/lecons-relire.mjs <lecons-publiques.jsonl> --poser <empreinte>
//     pose `relu` sur la leçon qui porte cette empreinte — une seule par appel, jamais toutes à la fois.
// L'empreinte couvre le texte : si la leçon a changé depuis l'affichage, elle ne désigne plus rien et rien n'est écrit.
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PUBLIES, aujourdHui, enAttente, estJour, poserRelu } from '../src/lib/lecons.mjs';
import { commande, droits, ecrire } from './lecons-cli.mjs';

const USAGE = 'Usage : scripts/avec-node.sh node frontend/scripts/lecons-relire.mjs <lecons-publiques.jsonl> [--poser <empreinte>] [--jour AAAA-MM-JJ]';

function lireArguments() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { poser: { type: 'string', multiple: true }, jour: { type: 'string' } } });
  if (positionals.length !== 1) throw new Error(`un seul chemin attendu\n${USAGE}`);
  const poser = values.poser ?? [];
  if (poser.length > 1) throw new Error('une seule leçon par appel : --poser ne se donne qu’une fois');
  if (values.jour !== undefined && !estJour(values.jour)) throw new Error(`--jour « ${values.jour} » invalide (AAAA-MM-JJ)`);
  // --jour (jour du relevé, comme pour lecons.mjs) est repris dans la commande conseillée : elle se rejoue telle quelle.
  return { source: resolve(positionals[0]), poser: poser[0], jour: values.jour ?? aujourdHui(), suite: values.jour ? ['--jour', values.jour] : [] };
}

/** Une leçon en entier : ses champs publiés d'abord, puis tout autre champ écrit sur la ligne. @param {unknown} o */
function enEntier(o) {
  if (typeof o !== 'object' || o === null) return [JSON.stringify(o)];
  const lecon = /** @type {Record<string, unknown>} */ (o);
  const publies = /** @type {readonly string[]} */ (PUBLIES);
  const champs = [...publies.filter((c) => c in lecon), ...Object.keys(lecon).filter((k) => !publies.includes(k))];
  return champs.map((c) => `${c} : ${JSON.stringify(lecon[c])}`);
}

/** @param {string} source @param {string} jour @param {string[]} suite */
function afficher(source, jour, suite) {
  const attente = enAttente(readFileSync(source, 'utf8'), jour);
  if (attente.length === 0) return console.log('Aucune leçon en attente de relecture.');
  for (const a of attente) {
    console.log(`\nligne ${a.n} — ${a.problemes.length > 0 ? 'refusée, à corriger dans la source' : a.etat}`);
    for (const ligne of enEntier(a.o)) console.log(`  ${ligne}`);
    for (const p of a.problemes) console.log(`  ✗ ${p}`);
    if (a.empreinte) console.log(`  empreinte : ${a.empreinte}\n  la marquer relue : ${commande('lecons-relire.mjs', source, ...suite, '--poser', a.empreinte)}`);
  }
  console.log(`\n${attente.length} leçon(s) non publiée(s).`);
}

/** @param {string} source @param {string} voulue @param {string} jour */
function poser(source, voulue, jour) {
  const cible = realpathSync(source);
  const lu = readFileSync(cible, 'utf8');
  const { texte, n } = poserRelu(lu, voulue, jour);
  // État relu juste avant d'écrire : si la source a bougé pendant l'appel, on ne l'écrase pas.
  if (readFileSync(cible, 'utf8') !== lu) throw new Error('la source a changé pendant l’appel : rien n’est écrit, réafficher les leçons à relire');
  ecrire(cible, texte, droits(cible));
  console.log(`Leçon de la ligne ${n} marquée relue : elle sera publiée au prochain passage de frontend/scripts/lecons.mjs.`);
}

try {
  const { source, poser: voulue, jour, suite } = lireArguments();
  if (voulue === undefined) afficher(source, jour, suite);
  else poser(source, voulue, jour);
} catch (e) {
  console.error(`Relecture refusée, rien n'est écrit :\n${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
