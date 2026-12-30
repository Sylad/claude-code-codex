// L142 — produit le contenu de /ce-qu-on-apprend/ (src/data/lecons.json) depuis lecons-publiques.jsonl.
// Lancé chaque lundi par le moteur, sur la machine du lead ; le JSON produit est à commiter.
// Depuis la racine : scripts/avec-node.sh node frontend/scripts/lecons.mjs <lecons-publiques.jsonl>
//   --jour AAAA-MM-JJ : jour du relevé (défaut : aujourd'hui, heure de Paris) ; --sortie <fichier> : autre sortie.
// Une ligne refusée : code 1, la raison de chaque refus, et la sortie n'est pas touchée.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { JOURS, estJour, produire } from '../src/lib/lecons.mjs';

const USAGE = 'Usage : scripts/avec-node.sh node frontend/scripts/lecons.mjs <lecons-publiques.jsonl> [--jour AAAA-MM-JJ] [--sortie <fichier>]';

function lireArguments() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { jour: { type: 'string' }, sortie: { type: 'string' } },
  });
  if (positionals.length !== 1) throw new Error(`un seul chemin attendu\n${USAGE}`);
  const jour = values.jour ?? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date());
  if (!estJour(jour)) throw new Error(`--jour « ${jour} » invalide (attendu : AAAA-MM-JJ)`);
  return { source: positionals[0], jour, sortie: values.sortie ?? fileURLToPath(new URL('../src/data/lecons.json', import.meta.url)) };
}

try {
  const { source, jour, sortie } = lireArguments();
  const releve = produire(readFileSync(source, 'utf8'), jour);
  const provisoire = `${sortie}.${process.pid}.tmp`;
  writeFileSync(provisoire, `${JSON.stringify(releve, null, 2)}\n`);
  renameSync(provisoire, sortie);
  console.log(`${releve.lecons.length} leçon(s) des ${JOURS} derniers jours au ${jour} → ${sortie}`);
} catch (e) {
  console.error(`Leçons refusées, rien n'est écrit :\n${e instanceof Error ? e.message : e}`);
  process.exit(1);
}
