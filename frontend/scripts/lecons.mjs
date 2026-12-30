// L142 — produit le contenu de /ce-qu-on-apprend/ (src/data/lecons.json) depuis lecons-publiques.jsonl.
// Lancé chaque lundi par le moteur, sur la machine du lead ; le JSON produit est à commiter.
// Depuis la racine : scripts/avec-node.sh node frontend/scripts/lecons.mjs <lecons-publiques.jsonl> --noms <liste>
//   --noms <fichier> : liste privée de noms, un par ligne, gardée HORS du dépôt (obligatoire) ;
//   --jour AAAA-MM-JJ : jour du relevé (défaut : aujourd'hui, heure de Paris) ; --sortie <fichier> : autre sortie.
// Seules les leçons relues (champ `relu`, posé par scripts/lecons-relire.mjs) sont publiées ; les autres sont
// nommées et attendent. Une ligne refusée ou la liste absente : code 1, la raison, et la sortie n'est pas touchée.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { JOURS, aujourdHui, estJour, lireNoms, produire } from '../src/lib/lecons.mjs';
import { commande, dansLeDepot, ecrire } from './lecons-cli.mjs';

// Chemins absolus : le rappel se rejoue depuis n'importe quel dossier, comme la commande conseillée.
const USAGE = `Usage : ${commande('lecons.mjs')} <lecons-publiques.jsonl> --noms <liste privée de noms, hors du dépôt> [--jour AAAA-MM-JJ] [--sortie <fichier>]`;

function lireArguments() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { jour: { type: 'string' }, sortie: { type: 'string' }, noms: { type: 'string' } },
  });
  if (positionals.length !== 1) throw new Error(`un seul chemin attendu\n${USAGE}`);
  const jour = values.jour ?? aujourdHui();
  if (!estJour(jour)) throw new Error(`--jour « ${jour} » invalide (attendu : AAAA-MM-JJ)`);
  return { source: positionals[0], jour, suite: values.jour ? ['--jour', jour] : [], noms: values.noms, sortie: values.sortie ?? fileURLToPath(new URL('../src/data/lecons.json', import.meta.url)) };
}

/** La liste privée, jamais recopiée ni citée : seul un mot trouvé dans une leçon est nommé. @param {string | undefined} fichier */
function listePrivee(fichier) {
  if (!fichier) throw new Error(`liste privée de noms absente : donner son chemin par --noms, aucune leçon n'est ajoutée sans elle\n${USAGE}`);
  if (!existsSync(fichier)) throw new Error(`liste privée de noms absente (« ${fichier} » n'existe pas) : aucune leçon n'est ajoutée sans elle`);
  if (dansLeDepot(fichier)) throw new Error(`la liste privée de noms « ${fichier} » est dans le dépôt : elle se garde hors du dépôt`);
  const texte = readFileSync(fichier, 'utf8');
  // Une liste en Latin-1 se lirait sans erreur et ne trouverait jamais « Élodie ».
  if (texte.includes('\uFFFD')) throw new Error(`la liste privée de noms « ${fichier} » n'est pas en UTF-8 : la réenregistrer en UTF-8, aucune leçon n'est ajoutée`);
  const noms = lireNoms(texte);
  if (noms.length === 0) throw new Error(`liste privée de noms vide (« ${fichier} ») : aucune leçon n'est ajoutée sans elle`);
  return noms;
}

try {
  const { source, jour, suite, noms, sortie } = lireArguments();
  const { releve, attente } = produire(readFileSync(source, 'utf8'), jour, listePrivee(noms));
  ecrire(sortie, `${JSON.stringify(releve, null, 2)}\n`);
  console.log(`${releve.lecons.length} leçon(s) relue(s) des ${JOURS} derniers jours au ${jour} → ${sortie}`);
  if (attente.length > 0) {
    console.log(`${attente.length} leçon(s) non publiée(s), en attente de relecture :`);
    for (const a of attente) console.log(`  ligne ${a.n} (${a.etat}) : ${JSON.stringify(a.regle)}`);
    console.log(`Les lire en entier : ${commande('lecons-relire.mjs', resolve(source), ...suite)}`);
  }
} catch (e) {
  console.error(`Leçons refusées, rien n'est écrit :\n${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
